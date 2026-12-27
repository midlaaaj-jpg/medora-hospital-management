from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from datetime import date
from accounts.serializers import UserSerializer
from .models import PatientProfile

User = get_user_model()


class PatientUserSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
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
        ]

        read_only_fields = ['id']

    def validate(self, attrs):

        user = User(
            username=attrs.get('username', ''),
            email=attrs.get('email', ''),
            first_name=attrs.get('first_name', ''),
            last_name=attrs.get('last_name', '')
        )

        try:
            validate_password(attrs['password'], user=user)

        except ValidationError as e:
            raise serializers.ValidationError({
                'password': e.messages
            })

        return attrs
class PatientValidationMixin:

    def validate_date_of_birth(self, value):

        if value > date.today():
            raise serializers.ValidationError(
                "Date of birth cannot be in the future."
            )

        return value

    def validate_contact(self, value):

        if not value.isascii() or not value.isdigit():
            raise serializers.ValidationError(
                "Contact number must contain only digits."
            )

        if len(value) != 10:
            raise serializers.ValidationError(
                "Contact number must contain 10 digits."
            )

        return value
class PatientRegistrationSerializer(PatientValidationMixin,serializers.ModelSerializer):

    user = PatientUserSerializer()

    class Meta:
        model = PatientProfile

        fields = [
            'id',
            'user',
            'patient_id',
            'date_of_birth',
            'gender',
            'contact',
            'blood_group',
            'address',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'patient_id',
            'created_at',
            'updated_at',
        ]
    @transaction.atomic
    def create(self, validated_data):

        user_data = validated_data.pop('user')

        user = User.objects.create_user(
            **user_data,
            role='patient'
        )

        patient = PatientProfile.objects.create(
            user=user,
            **validated_data
        )

        return patient

class PatientResponseSerializer(serializers.ModelSerializer):

    user = UserSerializer(read_only=True)
    age = serializers.IntegerField(read_only=True)

    is_active = serializers.BooleanField(
        source='user.is_active',
        read_only=True
    )

    class Meta:
        model = PatientProfile

        fields = [
            'id',
            'user',
            'patient_id',
            'date_of_birth',
            'age',
            'gender',
            'contact',
            'blood_group',
            'address',
            'medical_history',
            'is_active',
            'created_at',
            'updated_at'
        ]

        read_only_fields = fields

class PatientBasicSerializer(serializers.ModelSerializer):

    full_name = serializers.SerializerMethodField()

    age = serializers.IntegerField(read_only=True)

    class Meta:
        model = PatientProfile

        fields = [
            'id',
            'patient_id',
            'full_name',
            'date_of_birth',
            'age',
            'gender',
            'contact',
            'blood_group',
            'address',
            'created_at',
        ]

        read_only_fields = fields

    def get_full_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

class PatientUserUpdateSerializer(serializers.ModelSerializer):

    class Meta:
        model = User

        fields = [
            'first_name',
            'last_name',
            'email'
        ]
class PatientUpdateSerializer(
    PatientValidationMixin,
    serializers.ModelSerializer
):

    user = PatientUserUpdateSerializer()

    class Meta:
        model = PatientProfile

        fields = [
            'user',
            'date_of_birth',
            'gender',
            'contact',
            'blood_group',
            'address'
        ]

    @transaction.atomic
    def update(self, instance, validated_data):

        user_data = validated_data.pop('user', {})

        user = instance.user

        for attr, value in user_data.items():
            setattr(user, attr, value)

        if user_data:
            user.save()

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()

        return instance

class PatientOwnUpdateSerializer(PatientUpdateSerializer):

    class Meta:
        model = PatientProfile

        fields = [
            'user',
            'contact',
            'address'
        ]

class PatientChangePasswordSerializer(serializers.Serializer):

    old_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    new_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    confirm_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    def validate(self, attrs):

        user = self.context['request'].user

        if not user.check_password(attrs['old_password']):
            raise serializers.ValidationError({
                "old_password": "Incorrect old password."
            })

        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError({
                "confirm_password": "Passwords do not match."
            })

        if attrs['old_password'] == attrs['new_password']:
            raise serializers.ValidationError({
                "new_password": "New password must be different."
            })

        try:
            validate_password(
                attrs['new_password'],
                user=user
            )

        except ValidationError as e:
            raise serializers.ValidationError({
                "new_password": e.messages
            })

        return attrs

class DoctorPatientDetailSerializer(serializers.ModelSerializer):

    full_name = serializers.SerializerMethodField()
    age = serializers.IntegerField(read_only=True)

    class Meta:
        model = PatientProfile

        fields = [
            'id',
            'patient_id',
            'full_name',
            'date_of_birth',
            'age',
            'gender',
            'blood_group',
            'medical_history'
        ]

        read_only_fields = fields

    def get_full_name(self, obj):
        return (
            obj.user.get_full_name()
            or obj.user.username
        )