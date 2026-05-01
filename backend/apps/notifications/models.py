import uuid

from django.conf import settings
from django.db import models


class Notification(models.Model):
    class Event(models.TextChoices):
        APPROVAL_REQUEST = "approval_request", "Content approval request"
        SCHEDULED_REMINDER = "scheduled_reminder", "Scheduled post reminder"
        SYSTEM = "system", "System alert"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    event = models.CharField(max_length=50, choices=Event.choices)
    message = models.CharField(max_length=512)
    read = models.BooleanField(default=False)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.message[:50]
