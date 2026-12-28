from django.contrib.auth.models import User
from django.db.models import Q
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from accounts.models import UserProfile

from .models import Conversation, Message
from .serializers import ConversationSerializer, MessageSerializer


def is_chat_user(user):
    if not user.is_active or user.is_superuser:
        return False

    try:
        profile = user.userprofile

        return (
            profile.role in ['employee', 'manager']
            and profile.is_approved
        )

    except UserProfile.DoesNotExist:
        return False


def is_conversation_member(conversation, user):
    return (
        conversation.participant_one_id == user.id
        or conversation.participant_two_id == user.id
    )


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def conversations_view(request):

    if not is_chat_user(request.user):
        return Response(
            {'error': 'You are not allowed to use chat.'},
            status=status.HTTP_403_FORBIDDEN
        )

    if request.method == 'GET':

        conversations = Conversation.objects.filter(
            Q(participant_one=request.user) |
            Q(participant_two=request.user)
        ).select_related(
            'participant_one',
            'participant_two'
        ).prefetch_related('messages').order_by('-updated_at')

        serializer = ConversationSerializer(
            conversations,
            many=True,
            context={'request': request}
        )

        return Response(serializer.data)

    target_id = request.data.get('user_id')

    if not target_id:
        return Response(
            {'error': 'user_id is required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        target_user = User.objects.get(
            id=target_id,
            is_active=True
        )
    except (User.DoesNotExist, ValueError, TypeError):
        return Response(
            {'error': 'User not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    if target_user.id == request.user.id:
        return Response(
            {'error': 'You cannot chat with yourself'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not is_chat_user(target_user):
        return Response(
            {'error': 'This user is not available for chat'},
            status=status.HTTP_403_FORBIDDEN
        )

    user_one, user_two = sorted(
        [request.user, target_user],
        key=lambda user: user.id
    )

    conversation, created = Conversation.objects.get_or_create(
        participant_one=user_one,
        participant_two=user_two
    )

    serializer = ConversationSerializer(
        conversation,
        context={'request': request}
    )

    return Response(
        serializer.data,
        status=(
            status.HTTP_201_CREATED
            if created else status.HTTP_200_OK
        )
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def conversation_messages_view(request, conversation_id):

    if not is_chat_user(request.user):
        return Response(
            {'error': 'You are not allowed to use chat.'},
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        conversation = Conversation.objects.get(id=conversation_id)
    except Conversation.DoesNotExist:
        return Response(
            {'error': 'Conversation not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    if not is_conversation_member(conversation, request.user):
        return Response(
            {'error': 'You cannot access this conversation'},
            status=status.HTTP_403_FORBIDDEN
        )

    messages = conversation.messages.select_related(
        'sender'
    ).all()

    serializer = MessageSerializer(messages, many=True)

    return Response(serializer.data)