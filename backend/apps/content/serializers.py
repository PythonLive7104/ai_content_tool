from rest_framework import serializers

from apps.content.models import Content


class ContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Content
        fields = (
            "id",
            "title",
            "body",
            "platform",
            "status",
            "is_template",
            "scheduled_at",
            "tone",
            "engagement_rate",
            "campaign",
            "organization",
            "created_by",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("organization", "created_by", "created_at", "updated_at")

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            from apps.campaigns.models import Campaign

            self.fields["campaign"].queryset = Campaign.objects.filter(
                organization=request.user.organization
            )

    def validate_campaign(self, value):
        if value is None:
            return value
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            raise serializers.ValidationError("Authentication required.")
        from apps.campaigns.models import Campaign

        if not Campaign.objects.filter(pk=value, organization=request.user.organization).exists():
            raise serializers.ValidationError("Campaign not found in your organization.")
        return value


class GenerateContentSerializer(serializers.Serializer):
    prompt = serializers.CharField(max_length=4000)
    tone = serializers.ChoiceField(
        choices=("professional", "casual", "technical"),
        default="professional",
    )
    platform = serializers.ChoiceField(choices=Content.Platform.choices)
    persist = serializers.BooleanField(default=False)
    campaign = serializers.UUIDField(required=False, allow_null=True)

    def validate_campaign(self, value):
        if value is None:
            return value
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            raise serializers.ValidationError("Authentication required.")
        from apps.campaigns.models import Campaign

        if not Campaign.objects.filter(pk=value, organization=request.user.organization).exists():
            raise serializers.ValidationError("Campaign not found in your organization.")
        return value
