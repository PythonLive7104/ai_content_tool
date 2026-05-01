from django.db.models import Avg, Count
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.content.models import Content
from apps.notifications.models import Notification
from apps.users.permissions import IsOrganizationMember


class DashboardMetricsAPIView(APIView):
    permission_classes = [IsAuthenticated, IsOrganizationMember]

    def get(self, request):
        org = request.user.organization
        contents = Content.objects.filter(organization=org)

        since = request.query_params.get("since")
        platform = request.query_params.get("platform")
        campaign_id = request.query_params.get("campaign")

        qs = contents
        if since:
            qs = qs.filter(created_at__gte=since)
        if platform:
            qs = qs.filter(platform=platform)
        if campaign_id:
            qs = qs.filter(campaign_id=campaign_id)

        published = qs.filter(status=Content.Status.PUBLISHED).count()
        drafts = qs.filter(status=Content.Status.DRAFT).count()
        scheduled = qs.filter(status=Content.Status.SCHEDULED).count()

        engagement = qs.filter(engagement_rate__isnull=False).aggregate(
            avg=Avg("engagement_rate")
        )["avg"]

        platform_breakdown = list(
            qs.values("platform").annotate(posts=Count("id")).order_by("-posts")
        )

        now = timezone.now()
        upcoming = (
            qs.filter(status=Content.Status.SCHEDULED, scheduled_at__gte=now)
            .order_by("scheduled_at")[:5]
            .values("id", "title", "scheduled_at", "platform")
        )

        bell_count = Notification.objects.filter(user=request.user, read=False).count()

        return Response(
            {
                "kpis": {
                    "posts_published": published,
                    "drafts": drafts,
                    "scheduled": scheduled,
                    "engagement_rate_avg": round(engagement or 0, 4),
                },
                "platform_breakdown": platform_breakdown,
                "scheduled_preview": list(upcoming),
                "unread_notifications": bell_count,
            }
        )
