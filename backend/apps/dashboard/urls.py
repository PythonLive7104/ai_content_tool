from django.urls import path

from apps.dashboard.views import DashboardMetricsAPIView

urlpatterns = [
    path("metrics/", DashboardMetricsAPIView.as_view(), name="dashboard-metrics"),
]
