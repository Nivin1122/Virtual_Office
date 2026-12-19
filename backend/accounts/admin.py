from django.contrib import admin
from .models import UserProfile

# Register your models here.



@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):

    list_display = ('user', 'role', 'is_approved')
    list_filter = ('role', 'is_approved')
    search_fields = ('user__username', 'user__email')

    list_editable = ('is_approved',)
