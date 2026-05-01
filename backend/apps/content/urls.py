from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.content.views import ContentViewSet, GenerateContentAPIView

router = DefaultRouter()
router.register("content", ContentViewSet, basename="content")

urlpatterns = [
    path("content/generate/", GenerateContentAPIView.as_view(), name="content-generate"),
    path("", include(router.urls)),
]
