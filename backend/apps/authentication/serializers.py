from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.mail import send_mail
from django.core.signing import BadSignature, SignatureExpired, TimestampSigner
from django.template.loader import render_to_string
from django.utils.crypto import get_random_string
from django.utils.text import slugify
from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.users.models import Organization, User


class EmailAwareTokenSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        if settings.EMAIL_VERIFICATION_REQUIRED and not self.user.email_verified:
            raise ValidationError(
                {"detail": "Email address is not verified. Check your inbox for the link."}
            )
        return data


class SignupSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    name = serializers.CharField(max_length=150)
    company_name = serializers.CharField(max_length=255)
    role = serializers.ChoiceField(choices=[User.Role.MANAGER, User.Role.USER])

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value.lower()

    def validate(self, attrs):
        validate_password(attrs["password"])
        return attrs

    def create(self, validated_data):
        base = slugify(validated_data["company_name"])[:200] or "org"
        slug = base
        if Organization.objects.filter(slug=slug).exists():
            slug = f"{base}-{get_random_string(6).lower()}"

        org = Organization.objects.create(
            name=validated_data["company_name"],
            slug=slug,
        )
        user = User.objects.create_user(
            username=validated_data["email"],
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data["name"],
            organization=org,
            role=validated_data["role"],
            email_verified=not settings.EMAIL_VERIFICATION_REQUIRED,
        )
        return user


class EmailVerificationSerializer(serializers.Serializer):
    token = serializers.CharField()

    def validate(self, attrs):
        signer = TimestampSigner()
        try:
            uid = signer.unsign(attrs["token"], max_age=60 * 60 * 72)
        except SignatureExpired as exc:
            raise ValidationError({"token": "Verification link expired."}) from exc
        except BadSignature as exc:
            raise ValidationError({"token": "Invalid verification token."}) from exc

        try:
            user = User.objects.get(pk=int(uid))
        except (User.DoesNotExist, ValueError) as exc:
            raise ValidationError({"token": "User not found."}) from exc

        attrs["user"] = user
        return attrs


class SendVerificationEmailSerializer(serializers.Serializer):
    email = serializers.EmailField()


def send_verification_email(user: User) -> None:
    signer = TimestampSigner()
    token = signer.sign(str(user.pk))
    link = f"{settings.FRONTEND_URL.rstrip('/')}/verify-email?token={token}"
    subject = "Verify your ContentPilot AI account"
    body = render_to_string(
        "authentication/verify_email.txt",
        {"user": user, "link": link},
    )
    send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False)
