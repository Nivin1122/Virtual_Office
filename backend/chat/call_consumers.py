
import json

from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth import get_user_model


User = get_user_model()

ALLOWED_EVENTS = {
    "call_invite",
    "call_accept",
    "call_reject",
    "offer",
    "answer",
    "ice_candidate",
    "call_end",
}


class CallConsumer(AsyncJsonWebsocketConsumer):

    async def connect(self):
        self.user = None
        self.user_group = None

        token = self.scope["query_string"].decode().split("token=")[-1]

        if not token:
            await self.close()
            return

        try:
            access_token = AccessToken(token)
            user_id = access_token["user_id"]
            self.user = await self.get_eligible_user(user_id)

        except (TokenError, KeyError, TypeError, ValueError):
            await self.close()
            return

        if not self.user:
            await self.close()
            return

        self.user_group = f"video_user_{self.user.id}"

        await self.channel_layer.group_add(
            self.user_group,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):
        if self.user_group:
            await self.channel_layer.group_discard(
                self.user_group,
                self.channel_name
            )

    async def receive_json(self, content, **kwargs):
        event_name = content.get("type")
        target_id = content.get("target_id")
        call_id = content.get("call_id")

        if event_name not in ALLOWED_EVENTS:
            return

        try:
            target_id = int(target_id)
        except (TypeError, ValueError):
            return

        if target_id == self.user.id or not call_id:
            return

        target = await self.get_eligible_user(target_id)

        if not target:
            await self.send_json({
                "type": "call_error",
                "message": "This user is not available for video calls."
            })
            return

        message = {
            "type": event_name,
            "call_id": str(call_id),
            "sender_id": self.user.id,
            "sender_username": self.user.username,
            "target_id": target.id,
        }

        # Forward only the fields needed for WebRTC.
        if event_name in ("offer", "answer"):
            message["sdp"] = content.get("sdp")

        elif event_name == "ice_candidate":
            message["candidate"] = content.get("candidate")

        await self.channel_layer.group_send(
            f"video_user_{target.id}",
            {
                "type": "call.signal",
                "message": message
            }
        )

    async def call_signal(self, event):
        await self.send_json(event["message"])

    @database_sync_to_async
    def get_eligible_user(self, user_id):
        try:
            user = User.objects.select_related("userprofile").get(
                id=user_id,
                is_active=True,
                is_superuser=False
            )

            profile = user.userprofile

            if (
                profile.role not in ["employee", "manager"]
                or not profile.is_approved
            ):
                return None

            return user

        except (User.DoesNotExist, AttributeError):
            return None