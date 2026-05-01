from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.authentication.serializers import (
    EmailAwareTokenSerializer,
    EmailVerificationSerializer,
    SendVerificationEmailSerializer,
    SignupSerializer,
    send_verification_email,
)


class LoginAPIView(TokenObtainPairView):
    serializer_class = EmailAwareTokenSerializer


class RefreshAPIView(TokenRefreshView):
    pass


class SignupAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        if settings.EMAIL_VERIFICATION_REQUIRED:
            send_verification_email(user)
            detail = "Account created. Check your email to verify before signing in."
        else:
            detail = "Account created. You can sign in now."
        return Response({"detail": detail}, status=status.HTTP_201_CREATED)


class VerifyEmailAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = EmailVerificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        user.email_verified = True
        user.save(update_fields=["email_verified"])
        return Response({"detail": "Email verified. You can sign in now."})


class ResendVerificationAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        from apps.users.models import User

        serializer = SendVerificationEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]
        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response(
                {"detail": "If an account exists for this email, a verification message was sent."}
            )
        if user.email_verified:
            return Response({"detail": "Already verified."})
        send_verification_email(user)
        return Response({"detail": "Verification email sent."})
