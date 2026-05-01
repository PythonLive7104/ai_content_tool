from django.urls import path

from apps.users.views import (
    MeAPIView,
    OrganizationMembersListAPIView,
    UserPreferencesAPIView,
)

urlpatterns = [
    path("users/me/", MeAPIView.as_view(), name="users-me"),
    path("users/me/preferences/", UserPreferencesAPIView.as_view(), name="users-preferences"),
    path(
        "users/teammates/",
        OrganizationMembersListAPIView.as_view(),
        name="users-teammates",
    ),
]
