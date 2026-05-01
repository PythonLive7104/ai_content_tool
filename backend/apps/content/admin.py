from django.contrib import admin

from apps.content.models import Content


@admin.register(Content)
class ContentAdmin(admin.ModelAdmin):
    list_display = ("title", "platform", "status", "organization", "created_at")
    list_filter = ("status", "platform")
