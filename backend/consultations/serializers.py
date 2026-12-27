from datetime import datetime

from rest_framework import serializers
from django.utils import timezone

from appointments.models import Appointment
from .models import Consultation


class ConsultationCreateSerializer(
    serializers.ModelSerializer
):

    appointment = serializers.PrimaryKeyRelatedField(
        queryset=Appointment.objects.all()
    )

    class Meta:
        model = Consultation

        fields = [
            'appointment',
            'symptoms',
            'diagnosis',
            'treatment_plan',
            'notes',
            'follow_up_date',
        ]

    def validate_appointment(self, appointment):

        user = self.context['request'].user

        if appointment.doctor.user_id != user.id:
            raise serializers.ValidationError(
                'Invalid appointment.'
            )

        if appointment.status != 'confirmed':
            raise serializers.ValidationError(
                'Appointment must be confirmed.'
            )

        appointment_datetime = timezone.make_aware(
            datetime.combine(
                appointment.appointment_date,
                appointment.appointment_time
            )
        )

        if appointment_datetime > timezone.now():
            raise serializers.ValidationError(
                'Future appointments cannot be consulted.'
            )

        if Consultation.objects.filter(
            appointment=appointment
        ).exists():
            raise serializers.ValidationError(
                'Consultation already exists.'
            )

        return appointment

    def validate_follow_up_date(self, value):

        if value and value < timezone.localdate():
            raise serializers.ValidationError(
                'Follow-up date cannot be in the past.'
            )

        return value


class ConsultationResponseSerializer(
    serializers.ModelSerializer
):

    patient_name = serializers.SerializerMethodField()

    doctor_name = serializers.SerializerMethodField()

    patient_code = serializers.CharField(
        source='appointment.patient.patient_id',
        read_only=True
    )

    appointment_date = serializers.DateField(
        source='appointment.appointment_date',
        read_only=True
    )

    class Meta:
        model = Consultation

        fields = [
            'id',
            'appointment',
            'patient_name',
            'patient_code',
            'doctor_name',
            'appointment_date',
            'symptoms',
            'diagnosis',
            'treatment_plan',
            'notes',
            'follow_up_date',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields

    def get_patient_name(self, obj):

        user = obj.appointment.patient.user

        return user.get_full_name() or user.username

    def get_doctor_name(self, obj):

        user = obj.appointment.doctor.user

        return user.get_full_name() or user.username


class PatientConsultationSerializer(
    ConsultationResponseSerializer
):

    class Meta(ConsultationResponseSerializer.Meta):

        fields = [
            field
            for field in
            ConsultationResponseSerializer.Meta.fields
            if field != 'notes'
        ]

        read_only_fields = fields


class ConsultationUpdateSerializer(
    serializers.ModelSerializer
):

    class Meta:
        model = Consultation

        fields = [
            'symptoms',
            'diagnosis',
            'treatment_plan',
            'notes',
            'follow_up_date',
        ]

    def validate_follow_up_date(self, value):

        if value and value < timezone.localdate():
            raise serializers.ValidationError(
                'Follow-up date cannot be in the past.'
            )

        return value