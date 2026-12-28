import json

from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async

from django.contrib.auth.models import User
from django.db.models import Q
from django.utils import timezone

from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError

from .models import Conversation, Message


class ChatConsumer(AsyncJsonWebsocketConsumer):

    async def connect(self):

        self.conversation_id = self.scope['url_route']['kwargs'][
            'conversation_id'
        ]

        self.room_group_name = f'chat_{self.conversation_id}'

        query_string = self.scope['query_string'].decode()

        token = None

        for item in query_string.split('&'):
            if item.startswith('token='):
                token = item.split('=', 1)[1]
                break

        if not token:
            await self.close(code=4401)
            return

        self.user = await self.get_user_from_token(token)

        if not self.user:
            await self.close(code=4401)
            return

        allowed = await self.check_conversation_access(
            self.conversation_id,
            self.user.id
        )

        if not allowed:
            await self.close(code=4403)
            return

        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):

        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )

    async def receive_json(self, content, **kwargs):

        message_content = content.get('message', '')

        if not isinstance(message_content, str):
            return

        message_content = message_content.strip()

        if not message_content or len(message_content) > 5000:
            return

        try:
            message = await self.save_message(
                self.conversation_id,
                self.user.id,
                message_content
            )

            if not message:
                return

            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'chat_message',
                    'message': message
                }
            )

        except Exception:
            import logging
            logger = logging.getLogger(__name__)
            logger.exception("Chat message broadcasting failed")

    async def chat_message(self, event):

        await self.send_json({
            'type': 'chat_message',
            'message': event['message']
        })

    @database_sync_to_async
    def get_user_from_token(self, token):

        try:
            validated_token = AccessToken(token)

            user_id = validated_token['user_id']

            user = User.objects.get(
                id=user_id,
                is_active=True,
                is_superuser=False
            )

            profile = user.userprofile

            if (
                profile.role not in ['employee', 'manager']
                or not profile.is_approved
            ):
                return None

            return user

        except (
            TokenError,
            User.DoesNotExist,
            KeyError,
            AttributeError
        ):
            return None

    @database_sync_to_async
    def check_conversation_access(self, conversation_id, user_id):

        return Conversation.objects.filter(
            id=conversation_id
        ).filter(
            Q(participant_one_id=user_id) |
            Q(participant_two_id=user_id)
        ).exists()

    @database_sync_to_async
    def save_message(self, conversation_id, user_id, content):

        try:
            conversation = Conversation.objects.get(
                id=conversation_id
            )

            if not (
                conversation.participant_one_id == user_id
                or conversation.participant_two_id == user_id
            ):
                return None

            message = Message.objects.create(
                conversation=conversation,
                sender_id=user_id,
                content=content
            )

            conversation.updated_at = timezone.now()
            conversation.save(update_fields=['updated_at'])

            return {
                'id': message.id,
                'conversation': conversation.id,
                'sender': user_id,
                'sender_username': message.sender.username,
                'content': message.content,
                'timestamp': message.timestamp.isoformat(),
                'is_read': False
            }

        except Conversation.DoesNotExist:
            return None