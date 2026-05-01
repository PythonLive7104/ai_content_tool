from django.contrib.auth import get_user_model
from django.db.models import Avg, Count
from rest_framework import serializers

from apps.campaigns.models import Campaign
from apps.content.models import Content

User = get_user_model()


class CampaignSerializer(serializers.ModelSerializer):
    members = serializers.PrimaryKeyRelatedField(many=True, read_only=True)
    member_summaries = serializers.SerializerMethodField(read_only=True)
    content_count = serializers.SerializerMethodField(read_only=True)
    performance = serializers.SerializerMethodField(read_only=True)
    member_ids = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.none(),
        many=True,
        write_only=True,
        required=False,
    )

    class Meta:
        model = Campaign
        fields = (
            "id",
            "name",
            "description",
            "members",
            "member_summaries",
            "content_count",
            "performance",
            "member_ids",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "members",
            "member_summaries",
            "content_count",
            "performance",
            "created_by",
            "created_at",
            "updated_at",
        )

    def get_content_count(self, obj):
        if hasattr(obj, "content_count"):
            return obj.content_count
        return obj.contents.count()

    def get_performance(self, obj):
        if not self.context.get("with_performance"):
            return None
        qs = Content.objects.filter(campaign_id=obj.pk, organization=obj.organization)
        breakdown_qs = qs.values("status").annotate(n=Count("id"))
        breakdown = {row["status"]: row["n"] for row in breakdown_qs}
        avg_eng = qs.filter(engagement_rate__isnull=False).aggregate(avg=Avg("engagement_rate"))["avg"]
        draft_like = sum(
            breakdown.get(s, 0)
            for s in (
                Content.Status.DRAFT,
                Content.Status.PENDING_APPROVAL,
                Content.Status.APPROVED,
            )
        )
        return {
            "posts_total": qs.count(),
            "published_count": breakdown.get(Content.Status.PUBLISHED, 0),
            "scheduled_count": breakdown.get(Content.Status.SCHEDULED, 0),
            "archived_count": breakdown.get(Content.Status.ARCHIVED, 0),
            "draft_pipeline_count": draft_like,
            "status_breakdown": breakdown,
            "avg_engagement_rate": round(float(avg_eng or 0), 4),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        org = self.context.get("organization")
        if org is not None:
            self.fields["member_ids"].queryset = User.objects.filter(organization=org)

    def get_member_summaries(self, obj):
        return [
            {
                "id": u.id,
                "email": u.email,
                "first_name": u.first_name or "",
                "last_name": u.last_name or "",
                "role": u.role,
            }
            for u in obj.members.all()
        ]

    def create(self, validated_data):
        member_ids = validated_data.pop("member_ids", [])
        campaign = Campaign.objects.create(**validated_data)
        campaign.members.set(member_ids)
        return campaign

    def update(self, instance, validated_data):
        member_ids = validated_data.pop("member_ids", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if member_ids is not None:
            instance.members.set(member_ids)
        return instance
