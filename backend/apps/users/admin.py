from django.contrib import admin

from apps.users.models import Organization, User


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "created_at")


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("username", "email", "organization", "role", "email_verified")
    list_filter = ("role", "email_verified")
