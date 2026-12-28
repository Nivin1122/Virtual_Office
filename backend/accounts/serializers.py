from rest_framework import serializers
from .models import UserProfile
from django.contrib.auth.models import User


class UserListSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username')
    email = serializers.EmailField(source='user.email')
    first_name = serializers.CharField(source='user.first_name')
    last_name = serializers.CharField(source='user.last_name')
    profile_image = serializers.ImageField(read_only=True)

    class Meta:
        model = UserProfile
        fields = [
            'id',         
            'user_id',     
            'username',
            'first_name',
            'last_name',
            'email',
            'role',
            'profile_image',
            'department',
            'designation',
        ]


class UserProfileSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source='user.username',
        read_only=True
    )

    email = serializers.EmailField(
        source='user.email'
    )

    first_name = serializers.CharField(
        source='user.first_name',
        required=False,
        allow_blank=True
    )

    last_name = serializers.CharField(
        source='user.last_name',
        required=False,
        allow_blank=True
    )

    profile_image = serializers.ImageField(
        required=False,
        allow_null=True
    )

    class Meta:
        model = UserProfile

        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'email',
            'role',
            'profile_image',
            'phone',
            'department',
            'designation',
            'bio',
            'joining_date',
        ]

        read_only_fields = ['id', 'username', 'role']

    def update(self, instance, validated_data):

        user_data = validated_data.pop('user', {})

        user = instance.user

        user.first_name = user_data.get(
            'first_name',
            user.first_name
        )

        user.last_name = user_data.get(
            'last_name',
            user.last_name
        )

        user.email = user_data.get(
            'email',
            user.email
        )

        user.save()

        return super().update(instance, validated_data)