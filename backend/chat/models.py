from django.db import models
from django.contrib.auth.models import User


class Conversation(models.Model):

    participant_one = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='chat_conversations_one'
    )

    participant_two = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='chat_conversations_two'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['participant_one', 'participant_two'],
                name='unique_one_to_one_conversation'
            )
        ]

    def save(self, *args, **kwargs):
        if self.participant_one_id and self.participant_two_id:
            if self.participant_one_id > self.participant_two_id:
                self.participant_one, self.participant_two = (
                    self.participant_two,
                    self.participant_one
                )

        super().save(*args, **kwargs)

    def __str__(self):
        return (
            f"{self.participant_one.username} - "
            f"{self.participant_two.username}"
        )


class Message(models.Model):

    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name='messages'
    )

    sender = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='sent_chat_messages'
    )

    content = models.TextField()

    timestamp = models.DateTimeField(auto_now_add=True)

    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"{self.sender.username}: {self.content[:40]}"