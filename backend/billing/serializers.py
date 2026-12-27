from rest_framework import serializers

from appointments.models import Appointment
from .models import Bill


class BillCreateSerializer(serializers.ModelSerializer):

    appointment = serializers.PrimaryKeyRelatedField(
        queryset=Appointment.objects.all()
    )

    class Meta:
        model = Bill
        fields = [
            'appointment',
            'medicine_fee',
            'lab_fee'
        ]

    def validate_appointment(self, appointment):

        if appointment.status != 'completed':
            raise serializers.ValidationError(
                'Only completed appointments can be billed.'
            )

        if Bill.objects.filter(
            appointment=appointment
        ).exists():
            raise serializers.ValidationError(
                'Bill already exists for this appointment.'
            )

        return appointment


class BillResponseSerializer(serializers.ModelSerializer):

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

    total_amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True
    )

    created_by_name = serializers.CharField(
        source='created_by.username',
        read_only=True
    )

    class Meta:
        model = Bill

        fields = [
            'id',
            'appointment',
            'patient_name',
            'patient_code',
            'doctor_name',
            'appointment_date',
            'consultation_fee',
            'medicine_fee',
            'lab_fee',
            'total_amount',
            'payment_status',
            'created_by_name',
            'paid_at',
            'created_at',
            'updated_at'
        ]

        read_only_fields = fields

    def get_patient_name(self, obj):
        user = obj.appointment.patient.user
        return user.get_full_name() or user.username

    def get_doctor_name(self, obj):
        user = obj.appointment.doctor.user
        return user.get_full_name() or user.username


class BillUpdateSerializer(serializers.ModelSerializer):

    class Meta:
        model = Bill

        fields = [
            'medicine_fee',
            'lab_fee'
        ]

class BillReceiptSerializer(BillResponseSerializer):

    receipt_number = serializers.SerializerMethodField()

    class Meta(BillResponseSerializer.Meta):

        fields = [
            'receipt_number',
            'id',
            'appointment',
            'patient_name',
            'patient_code',
            'doctor_name',
            'appointment_date',
            'consultation_fee',
            'medicine_fee',
            'lab_fee',
            'total_amount',
            'payment_status',
            'created_by_name',
            'paid_at'
        ]

        read_only_fields = fields

    def get_receipt_number(self, obj):

        return f"REC-{obj.id:06d}"