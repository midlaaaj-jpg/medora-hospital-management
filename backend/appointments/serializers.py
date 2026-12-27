from rest_framework import serializers
from django.utils import timezone

from doctors.models import DoctorProfile
from patients.models import PatientProfile

from .models import Appointment
from .services import get_available_slots


class AppointmentBookingSerializer(
    serializers.ModelSerializer
):

    patient = serializers.PrimaryKeyRelatedField(
        queryset=PatientProfile.objects.filter(
            user__is_active=True
        ),
        required=False
    )

    doctor = serializers.PrimaryKeyRelatedField(
        queryset=DoctorProfile.objects.filter(
            is_available=True,
            user__is_active=True,
            department__is_active=True
        )
    )

    class Meta:
        model = Appointment

        fields = [
            'id',
            'patient',
            'doctor',
            'appointment_date',
            'appointment_time',
            'reason',
        ]

        read_only_fields = ['id']

    def validate(self, attrs):

        user = self.context['request'].user

        if user.role == 'patient':

            patient = PatientProfile.objects.filter(
                user=user
            ).first()

            if not patient:
                raise serializers.ValidationError({
                    'patient': 'Patient profile not found.'
                })

            if (
                'patient' in attrs
                and attrs['patient'] != patient
            ):
                raise serializers.ValidationError({
                    'patient': 'You can only book for yourself.'
                })

            attrs['patient'] = patient

        elif user.role in ['admin', 'receptionist']:

            if 'patient' not in attrs:
                raise serializers.ValidationError({
                    'patient': 'This field is required.'
                })

        else:
            raise serializers.ValidationError(
                'You cannot book appointments.'
            )

        appointment_date = attrs['appointment_date']

        if appointment_date < timezone.localdate():
            raise serializers.ValidationError({
                'appointment_date':
                    'Past dates are not allowed.'
            })

        slots = get_available_slots(
            attrs['doctor'],
            appointment_date
        )

        selected_time = attrs[
            'appointment_time'
        ].isoformat()

        selected_slot = next(
            (
                slot for slot in slots
                if slot['start_time'] == selected_time
            ),
            None
        )

        if selected_slot is None:
            raise serializers.ValidationError({
                'appointment_time':
                    'Selected time slot is unavailable.'
            })

        attrs['slot_duration'] = selected_slot[
            'slot_duration'
        ]

        return attrs

    def create(self, validated_data):

        return Appointment.objects.create(
            **validated_data,
            booked_by=self.context['request'].user,
            status='pending'
        )


class AppointmentResponseSerializer(
    serializers.ModelSerializer
):

    patient_name = serializers.SerializerMethodField()

    patient_code = serializers.CharField(
        source='patient.patient_id',
        read_only=True
    )

    doctor_name = serializers.SerializerMethodField()

    department_name = serializers.CharField(
        source='doctor.department.name',
        read_only=True
    )

    booked_by_name = serializers.CharField(
        source='booked_by.username',
        read_only=True
    )

    class Meta:
        model = Appointment

        fields = [
            'id',
            'patient',
            'patient_name',
            'patient_code',
            'doctor',
            'doctor_name',
            'department_name',
            'appointment_date',
            'appointment_time',
            'slot_duration',
            'reason',
            'status',
            'booked_by',
            'booked_by_name',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields

    def get_patient_name(self, obj):

        return (
            obj.patient.user.get_full_name()
            or obj.patient.user.username
        )

    def get_doctor_name(self, obj):

        return (
            obj.doctor.user.get_full_name()
            or obj.doctor.user.username
        )
class AppointmentStatusSerializer(serializers.Serializer):

    status = serializers.ChoiceField(
        choices=[
            'confirmed',
            'completed',
            'cancelled'
        ]
    )


class AppointmentRescheduleSerializer(serializers.Serializer):

    appointment_date = serializers.DateField()

    appointment_time = serializers.TimeField()

    def validate(self, attrs):

        appointment = self.instance
        if hasattr(appointment, 'consultation'):

            raise serializers.ValidationError(
                'Appointment already has a consultation.'
            )

        if appointment.status not in [
            'pending', 'confirmed'
        ]:
            raise serializers.ValidationError(
                'This appointment cannot be rescheduled.'
            )

        slots = get_available_slots(
            appointment.doctor,
            attrs['appointment_date'],
            exclude_appointment_id=appointment.id
        )

        selected_time = attrs[
            'appointment_time'
        ].isoformat()

        selected_slot = next(
            (
                slot for slot in slots
                if slot['start_time'] == selected_time
            ),
            None
        )

        if selected_slot is None:
            raise serializers.ValidationError({
                'appointment_time':
                    'Selected time slot is unavailable.'
            })

        attrs['slot_duration'] = selected_slot[
            'slot_duration'
        ]

        return attrs

    def update(self, instance, validated_data):

        instance.appointment_date = validated_data[
            'appointment_date'
        ]

        instance.appointment_time = validated_data[
            'appointment_time'
        ]

        instance.slot_duration = validated_data[
            'slot_duration'
        ]

        instance.status = 'pending'

        instance.save()

        return instance