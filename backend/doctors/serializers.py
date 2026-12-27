
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from datetime import datetime,date

from .models import DoctorProfile,DoctorAvailability
from accounts.serializers import UserSerializer
from departments.serializers import DepartmentSerializer


User = get_user_model()


class DoctorUserSerializer(serializers.ModelSerializer):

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
            'password'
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
            validate_password(
                attrs['password'],
                user=user
            )

        except ValidationError as e:
            raise serializers.ValidationError({
                'password': e.messages
            })

        return attrs

class DoctorValidationMixin:

    def validate_department(self, value):
        if not value.is_active:
            raise serializers.ValidationError(
                "Cannot assign a doctor to an inactive department."
            )
        return value

    def validate_consultation_fee(self, value):
        if value < 0:
            raise serializers.ValidationError(
                "Consultation fee cannot be negative."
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

class DoctorRegistrationSerializer(DoctorValidationMixin,serializers.ModelSerializer):

    user = DoctorUserSerializer()

    class Meta:
        model = DoctorProfile

        fields = [
            'id',
            'user',
            'department',
            'specialization',
            'qualification',
            'experience',
            'contact',
            'consultation_fee',
            'is_available',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'created_at',
            'updated_at'
        ]

   

    @transaction.atomic
    def create(self, validated_data):

        user_data = validated_data.pop('user')

        user = User.objects.create_user(
            **user_data,
            role='doctor'
        )

        doctor = DoctorProfile.objects.create(
            user=user,
            **validated_data
        )

        return doctor


class DoctorResponseSerializer(serializers.ModelSerializer):

    user = UserSerializer(read_only=True)

    department = DepartmentSerializer(read_only=True)

    class Meta:
        model = DoctorProfile

        fields = [
            'id',
            'user',
            'department',
            'specialization',
            'qualification',
            'experience',
            'contact',
            'consultation_fee',
            'is_available',
            'created_at',
            'updated_at'
        ]

        read_only_fields = fields


class DoctorPublicSerializer(serializers.ModelSerializer):

    full_name = serializers.SerializerMethodField()

    department_name = serializers.CharField(
        source='department.name',
        read_only=True
    )

    class Meta:
        model = DoctorProfile

        fields = [
            'id',
            'full_name',
            'department',
            'department_name',
            'specialization',
            'qualification',
            'experience',
            'consultation_fee',
            'is_available'
        ]

        read_only_fields = fields

    def get_full_name(self, obj):
        return obj.user.get_full_name() or obj.user.username


class DoctorUserUpdateSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = [
            'first_name',
            'last_name',
            'email'
        ]

class DoctorUpdateSerializer(
    DoctorValidationMixin,
    serializers.ModelSerializer
):

    user = DoctorUserUpdateSerializer()

    class Meta:
        model = DoctorProfile

        fields = [
            'user',
            'department',
            'specialization',
            'qualification',
            'experience',
            'contact',
            'consultation_fee',
            'is_available'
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
   

class DoctorAvailabilitySerializer(serializers.ModelSerializer):

    day_name = serializers.CharField(
        source='get_day_of_week_display',
        read_only=True
    )

    class Meta:
        model = DoctorAvailability

        fields = [
            'id',
            'doctor',
            'day_of_week',
            'day_name',
            'start_time',
            'end_time',
            'slot_duration',
            'is_active'
        ]

        read_only_fields = ['id', 'day_name']
    def validate(self, attrs):

        start_time = attrs.get(
            'start_time',
            getattr(self.instance, 'start_time', None)
        )

        end_time = attrs.get(
            'end_time',
            getattr(self.instance, 'end_time', None)
        )

        slot_duration = attrs.get(
            'slot_duration',
            getattr(self.instance, 'slot_duration', 30)
        )

        if end_time <= start_time:
            raise serializers.ValidationError({
                "end_time": "End time must be after start time."
            })

        start_datetime = datetime.combine(
            date.today(), start_time
        )

        end_datetime = datetime.combine(
            date.today(), end_time
        )

        total_minutes = (
            end_datetime - start_datetime
        ).total_seconds() / 60

        if slot_duration > total_minutes:
            raise serializers.ValidationError({
                "slot_duration": "Slot duration cannot exceed working hours."
            })

        return attrs