from django.db.models import Count
from rest_framework import permissions, viewsets

from apps.campaigns.models import Campaign
from apps.campaigns.serializers import CampaignSerializer
from apps.users.permissions import IsOrganizationMember


class CampaignViewSet(viewsets.ModelViewSet):
    serializer_class = CampaignSerializer
    permission_classes = [permissions.IsAuthenticated, IsOrganizationMember]

    def get_queryset(self):
        return (
            Campaign.objects.filter(organization=self.request.user.organization)
            .annotate(content_count=Count("contents"))
            .prefetch_related("members")
            .order_by("-updated_at", "-pk")
        )

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["organization"] = self.request.user.organization
        ctx["with_performance"] = self.action == "retrieve"
        return ctx

    def perform_create(self, serializer):
        serializer.save(
            organization=self.request.user.organization,
            created_by=self.request.user,
        )
