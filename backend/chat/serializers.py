from rest_framework import serializers
from .models import Conversation, Message


class MessageSerializer(serializers.ModelSerializer):

    sender_username = serializers.CharField(
        source='sender.username',
        read_only=True
    )

    class Meta:
        model = Message
        fields = [
            'id',
            'conversation',
            'sender',
            'sender_username',
            'content',
            'timestamp',
            'is_read',
        ]

        read_only_fields = [
            'id',
            'conversation',
            'sender',
            'sender_username',
            'timestamp',
            'is_read',
        ]


class ConversationSerializer(serializers.ModelSerializer):

    other_user = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            'id',
            'other_user',
            'last_message',
            'created_at',
            'updated_at',
        ]

    def get_other_user(self, obj):
        request = self.context['request']

        other = (
            obj.participant_two
            if obj.participant_one_id == request.user.id
            else obj.participant_one
        )

        return {
            'id': other.id,
            'username': other.username,
            'first_name': other.first_name,
            'last_name': other.last_name,
        }

    def get_last_message(self, obj):
        message = obj.messages.order_by('-timestamp').first()

        if not message:
            return None

        return {
            'content': message.content,
            'sender': message.sender.username,
            'timestamp': message.timestamp,
        }