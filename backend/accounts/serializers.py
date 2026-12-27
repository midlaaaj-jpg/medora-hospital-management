from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from .models import User
from django.core.exceptions import ValidationError

class RegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        validators=[validate_password]
    )

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'password',
            'role'
        ]

        read_only_fields = ['id', 'role']

    def create(self, validated_data):
        user = User.objects.create_user(
            **validated_data,
            role='patient'
        )
        return user

class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

class UserSerializer(serializers.ModelSerializer):

    class Meta:
        model = User

        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role'
        ]

        read_only_fields = fields

class ReceptionistResponseSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'date_joined',
        ]
        read_only_fields = fields


class ReceptionistCreateSerializer(serializers.ModelSerializer):

    first_name = serializers.CharField(max_length=150)
    email = serializers.EmailField(required=True)

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    class Meta:
        model = User
        fields = [
            'username',
            'email',
            'first_name',
            'last_name',
            'password',
        ]

    def validate(self, attrs):

        user = User(
            username=attrs['username'],
            email=attrs['email'],
            first_name=attrs['first_name'],
            last_name=attrs.get('last_name', '')
        )

        try:
            validate_password(
                attrs['password'],
                user=user
            )

        except ValidationError as exc:
            raise serializers.ValidationError({
                'password': exc.messages
            })

        return attrs

    def create(self, validated_data):

        return User.objects.create_user(
            **validated_data,
            role='receptionist',
            is_active=True,
            is_staff=False,
            is_superuser=False
        )


class ReceptionistUpdateSerializer(serializers.ModelSerializer):

    first_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()

    class Meta:
        model = User
        fields = [
            'first_name',
            'last_name',
            'email',
        ]


class ReceptionistStatusSerializer(serializers.Serializer):

    is_active = serializers.BooleanField()