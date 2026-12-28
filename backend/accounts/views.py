from os import name

from django.shortcuts import render
from django.http import HttpResponse
from rest_framework.decorators import api_view,permission_classes
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import authenticate, login, logout
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.models import User
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.exceptions import TokenError

from .serializers import UserListSerializer
from .models import UserProfile
from .permissions import IsManagerOrEmployee
from .serializers import UserProfileSerializer

from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework import status

# Create your views here.



@api_view(['POST'])
def login_view(request):

    username = request.data.get('username')
    password = request.data.get('password')

    if not username or not password:
        return Response(
            {'error': 'Username and password are required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    user = authenticate(
        request,
        username=username,
        password=password
    )

    if user is None:
        return Response(
            {'error': 'Invalid username or password'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    if user.is_superuser:
        refresh = RefreshToken.for_user(user)

        return Response({
            'message': 'Superuser login successful',
            'role': 'admin',
            'username': user.username,
            'refresh': str(refresh),
            'access': str(refresh.access_token)
        }, status=status.HTTP_200_OK)

    try:
        profile = UserProfile.objects.get(user=user)

    except UserProfile.DoesNotExist:
        return Response(
            {'error': 'User profile not found'},
            status=status.HTTP_403_FORBIDDEN
        )

    if not profile.is_approved:
        return Response(
            {'error': 'Your registration is waiting for admin approval'},
            status=status.HTTP_403_FORBIDDEN
        )

    refresh = RefreshToken.for_user(user)

    return Response({
        'message': 'Login successful',
        'role': profile.role,
        'username': user.username,
        'refresh': str(refresh),
        'access': str(refresh.access_token)
    }, status=status.HTTP_200_OK)





@api_view(['POST'])
def register_view(request):

    username = request.data.get('username')
    password = request.data.get('password')
    email = request.data.get('email')
    role = request.data.get('role')

    if not username or not password or not email or not role:
        return Response(
            {'error': 'All fields are required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if role not in ['manager', 'employee']:
        return Response(
            {'error': 'Invalid user role'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if User.objects.filter(username=username).exists():
        return Response(
            {'error': 'User already exists'},
            status=status.HTTP_400_BAD_REQUEST
        )

    if User.objects.filter(email=email).exists():
        return Response(
            {'error': 'Email already exists'},
            status=status.HTTP_400_BAD_REQUEST
        )

    user = User.objects.create_user(
        username=username,
        password=password,
        email=email
    )

    UserProfile.objects.create(
        user=user,
        role=role,
        is_approved=False
    )

    return Response(
        {'message': 'Registration successful. Waiting for admin approval.'},
        status=status.HTTP_201_CREATED
    )




@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):

    try:
        refresh_token = request.data.get('refresh')

        if not refresh_token:
            return Response(
                {'error': 'Refresh token is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        token = RefreshToken(refresh_token)
        token.blacklist()

        return Response(
            {'message': 'Logout successful'},
            status=status.HTTP_200_OK
        )

    except TokenError:
        return Response(
            {'error': 'Invalid or expired refresh token'},
            status=status.HTTP_400_BAD_REQUEST
        )



@api_view(['GET'])
@permission_classes([IsAuthenticated])
def employee_manager_list_view(request):

    user = request.user

    if user.is_superuser:
        return Response(
            {'error': 'Access denied'},
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        profile = user.userprofile
    except UserProfile.DoesNotExist:
        return Response(
            {'error': 'User profile not found'},
            status=status.HTTP_403_FORBIDDEN
        )

    if profile.role not in ['manager', 'employee'] or not profile.is_approved:
        return Response(
            {'error': 'Access denied'},
            status=status.HTTP_403_FORBIDDEN
        )

    users = UserProfile.objects.filter(
        role__in=['manager', 'employee'],
        is_approved=True,
        user__is_active=True
    ).select_related('user').order_by('role', 'user__username')

    serializer = UserListSerializer(users, many=True, context={'request': request})

    return Response({
        'message': 'Users retrieved successfully',
        'users': serializer.data
    }, status=status.HTTP_200_OK)



@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_users_view(request):

    if not request.user.is_superuser:
        return Response(
            {'error': 'Permission denied'},
            status=status.HTTP_403_FORBIDDEN
        )

    profiles = UserProfile.objects.select_related('user').all()

    users = []

    for profile in profiles:
        users.append({
            'id': profile.id,
            'username': profile.user.username,
            'email': profile.user.email,
            'role': profile.role,
            'is_approved': profile.is_approved
        })

    return Response(users, status=status.HTTP_200_OK)




@api_view(['POST'])
@permission_classes([IsAuthenticated])
def approve_user_view(request, user_id):

    if not request.user.is_superuser:
        return Response(
            {'error': 'Permission denied'},
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        profile = UserProfile.objects.get(id=user_id)

    except UserProfile.DoesNotExist:
        return Response(
            {'error': 'User not found'},
            status=status.HTTP_404_NOT_FOUND
        )

    is_approved = request.data.get('is_approved')

    if not isinstance(is_approved, bool):
        return Response(
            {'error': 'Invalid approval status'},
            status=status.HTTP_400_BAD_REQUEST
        )

    profile.is_approved = is_approved
    profile.save()

    return Response(
        {'message': 'User approval status updated successfully'},
        status=status.HTTP_200_OK
    )



@api_view(['GET', 'PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def my_profile_view(request):

    user = request.user

    # Create an admin profile if the superuser does not have one.
    if user.is_superuser:
        profile, created = UserProfile.objects.get_or_create(
            user=user,
            defaults={
                'role': 'admin',
                'is_approved': True
            }
        )

    else:
        try:
            profile = UserProfile.objects.get(user=user)

        except UserProfile.DoesNotExist:
            return Response(
                {'error': 'Your profile was not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        if not profile.is_approved or not user.is_active:
            return Response(
                {'error': 'Your account is not approved or active'},
                status=status.HTTP_403_FORBIDDEN
            )

    if request.method == 'GET':

        serializer = UserProfileSerializer(
            profile,
            context={'request': request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    serializer = UserProfileSerializer(
        profile,
        data=request.data,
        partial=(request.method == 'PATCH'),
        context={'request': request}
    )

    if serializer.is_valid():
        serializer.save()

        return Response(
            {
                'message': 'Profile updated successfully',
                'profile': serializer.data
            },
            status=status.HTTP_200_OK
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )