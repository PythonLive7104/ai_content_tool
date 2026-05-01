from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.authentication.urls")),
    path("api/", include("apps.users.urls")),
    path("api/", include("apps.content.urls")),
    path("api/", include("apps.campaigns.urls")),
    path("api/", include("apps.notifications.urls")),
    path("api/dashboard/", include("apps.dashboard.urls")),
]
