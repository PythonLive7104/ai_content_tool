from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.content.models import Content
from apps.content.serializers import ContentSerializer, GenerateContentSerializer
from apps.content.services.ai_generation import (
    GenerationRequest,
    OpenAIGenerationError,
    generate_social_content,
)
from apps.notifications.models import Notification
from apps.users.models import User
from apps.users.permissions import IsOrganizationMember


class ContentViewSet(viewsets.ModelViewSet):
    serializer_class = ContentSerializer
    permission_classes = [permissions.IsAuthenticated, IsOrganizationMember]

    def get_queryset(self):
        qs = Content.objects.filter(organization=self.request.user.organization)
        platform = self.request.query_params.get("platform")
        status_filter = self.request.query_params.get("status")
        campaign = self.request.query_params.get("campaign")
        is_template = self.request.query_params.get("is_template", "").lower() in (
            "1",
            "true",
            "yes",
        )
        include_archived = self.request.query_params.get("include_archived", "").lower() in (
            "1",
            "true",
            "yes",
        )

        if platform:
            qs = qs.filter(platform=platform)
        if campaign:
            qs = qs.filter(campaign_id=campaign)
        if is_template:
            qs = qs.filter(is_template=True)

        if status_filter:
            qs = qs.filter(status=status_filter)
        elif not include_archived:
            qs = qs.exclude(status=Content.Status.ARCHIVED)

        return qs

    def perform_create(self, serializer):
        serializer.save(
            organization=self.request.user.organization,
            created_by=self.request.user,
        )

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["request"] = self.request
        return ctx

    def _serialize(self, content):
        return ContentSerializer(content, context={"request": self.request}).data

    @action(detail=True, methods=["post"], url_path="submit-for-approval")
    def submit_for_approval(self, request, pk=None):
        content = self.get_object()
        if content.status != Content.Status.DRAFT:
            return Response({"detail": "Only drafts can be submitted."}, status=status.HTTP_400_BAD_REQUEST)
        content.status = Content.Status.PENDING_APPROVAL
        content.save(update_fields=["status", "updated_at"])
        managers = User.objects.filter(
            organization=request.user.organization,
            role__in=(User.Role.ADMIN, User.Role.MANAGER),
        ).exclude(pk=request.user.pk)
        for mgr in managers:
            Notification.objects.create(
                user=mgr,
                event=Notification.Event.APPROVAL_REQUEST,
                message=f"{request.user.get_full_name() or request.user.email} submitted “{content.title}” for approval.",
                metadata={"content_id": str(content.id)},
            )
        return Response(self._serialize(content))

    @action(detail=True, methods=["post"], url_path="approve")
    def approve(self, request, pk=None):
        user = request.user
        if user.role not in (User.Role.ADMIN, User.Role.MANAGER):
            return Response({"detail": "Forbidden."}, status=status.HTTP_403_FORBIDDEN)
        content = self.get_object()
        if content.status != Content.Status.PENDING_APPROVAL:
            return Response({"detail": "Nothing to approve."}, status=status.HTTP_400_BAD_REQUEST)
        if content.scheduled_at:
            content.status = Content.Status.SCHEDULED
        else:
            content.status = Content.Status.APPROVED
        content.save(update_fields=["status", "updated_at"])
        return Response(self._serialize(content))

    @action(detail=True, methods=["post"], url_path="archive")
    def archive(self, request, pk=None):
        content = self.get_object()
        if content.status == Content.Status.ARCHIVED:
            return Response({"detail": "Already archived."}, status=status.HTTP_400_BAD_REQUEST)
        content.status = Content.Status.ARCHIVED
        content.save(update_fields=["status", "updated_at"])
        return Response(self._serialize(content))

    @action(detail=True, methods=["post"], url_path="restore")
    def restore(self, request, pk=None):
        content = self.get_object()
        if content.status != Content.Status.ARCHIVED:
            return Response({"detail": "Only archived posts can be restored."}, status=status.HTTP_400_BAD_REQUEST)
        content.status = Content.Status.DRAFT
        content.save(update_fields=["status", "updated_at"])
        return Response(self._serialize(content))


class GenerateContentAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsOrganizationMember]

    def post(self, request):
        ser = GenerateContentSerializer(data=request.data, context={"request": request})
        ser.is_valid(raise_exception=True)
        data = ser.validated_data
        try:
            result = generate_social_content(
                GenerationRequest(
                    prompt=data["prompt"],
                    tone=data["tone"],
                    platform=data["platform"],
                )
            )
        except OpenAIGenerationError as exc:
            return Response({"detail": exc.message}, status=status.HTTP_502_BAD_GATEWAY)

        payload = {"title": result.title, "body": result.body}

        if data.get("persist"):
            content = Content.objects.create(
                organization=request.user.organization,
                campaign_id=data.get("campaign"),
                title=result.title,
                body=result.body,
                platform=data["platform"],
                status=Content.Status.DRAFT,
                tone=data["tone"],
                created_by=request.user,
            )
            payload["content"] = ContentSerializer(content, context={"request": request}).data

        return Response(payload)
