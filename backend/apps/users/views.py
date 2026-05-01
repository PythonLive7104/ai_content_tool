from django.contrib.auth import get_user_model
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from apps.users.permissions import IsOrganizationMember
from apps.users.serializers import (
    UserBriefSerializer,
    UserPreferencesSerializer,
    UserSerializer,
)

User = get_user_model()


class OrganizationMembersListAPIView(generics.ListAPIView):
    """List users in the same organization (for campaign assignment, etc.)."""

    serializer_class = UserBriefSerializer
    permission_classes = [IsAuthenticated, IsOrganizationMember]

    def get_queryset(self):
        return User.objects.filter(organization=self.request.user.organization).order_by(
            "first_name", "email"
        )


class MeAPIView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated, IsOrganizationMember]

    def get_object(self):
        return self.request.user


class UserPreferencesAPIView(generics.UpdateAPIView):
    serializer_class = UserPreferencesSerializer
    permission_classes = [IsAuthenticated, IsOrganizationMember]
    http_method_names = ["patch"]

    def get_object(self):
        return self.request.user
