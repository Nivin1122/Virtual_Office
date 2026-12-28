from django.contrib import admin
from .models import Conversation, Message



@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'participant_one',
        'participant_two',
        'created_at',
    )

    search_fields = (
        'participant_one__username',
        'participant_two__username',
    )


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'conversation',
        'sender',
        'timestamp',
        'is_read',
    )

    search_fields = (
        'sender__username',
        'content',
    )

    list_filter = ('is_read', 'timestamp')