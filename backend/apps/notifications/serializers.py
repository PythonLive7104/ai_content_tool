from rest_framework import serializers

from apps.notifications.models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ("id", "event", "message", "read", "metadata", "created_at")
        read_only_fields = ("id", "event", "message", "metadata", "created_at")
