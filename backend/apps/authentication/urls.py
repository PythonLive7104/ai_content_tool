from django.urls import path

from apps.authentication.views import (
    LoginAPIView,
    RefreshAPIView,
    ResendVerificationAPIView,
    SignupAPIView,
    VerifyEmailAPIView,
)

urlpatterns = [
    path("login/", LoginAPIView.as_view(), name="auth-login"),
    path("signup/", SignupAPIView.as_view(), name="auth-signup"),
    path("refresh/", RefreshAPIView.as_view(), name="auth-refresh"),
    path("verify-email/", VerifyEmailAPIView.as_view(), name="auth-verify-email"),
    path(
        "resend-verification/",
        ResendVerificationAPIView.as_view(),
        name="auth-resend-verification",
    ),
]
