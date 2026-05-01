from rest_framework import serializers

from apps.users.models import Organization, User


class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = ("id", "name", "slug", "created_at")
        read_only_fields = fields


class UserSerializer(serializers.ModelSerializer):
    organization = OrganizationSerializer(read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "organization",
            "email_verified",
            "preferences",
        )
        read_only_fields = ("id", "username", "email", "role", "organization", "email_verified")


class UserBriefSerializer(serializers.ModelSerializer):
    """Org-scoped teammate picker (campaign members, etc.)."""

    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "role")
        read_only_fields = fields


class UserPreferencesSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("preferences",)
