from django.db import transaction
from rest_framework import serializers

from consultations.models import Consultation

from .models import Prescription, PrescriptionItem


class PrescriptionItemSerializer(
    serializers.ModelSerializer
):

    class Meta:
        model = PrescriptionItem

        fields = [
            'id',
            'medicine_name',
            'dosage',
            'frequency',
            'duration_days',
            'instructions',
        ]

        read_only_fields = ['id']


class PrescriptionCreateSerializer(
    serializers.ModelSerializer
):

    consultation = serializers.PrimaryKeyRelatedField(
        queryset=Consultation.objects.all()
    )

    items = PrescriptionItemSerializer(
        many=True,
        allow_empty=False
    )

    class Meta:
        model = Prescription

        fields = [
            'consultation',
            'instructions',
            'items',
        ]

    def validate_consultation(self, consultation):

        user = self.context['request'].user

        appointment = consultation.appointment

        if appointment.doctor.user_id != user.id:

            raise serializers.ValidationError(
                'Invalid consultation.'
            )

        if appointment.status != 'confirmed':

            raise serializers.ValidationError(
                'Appointment must be confirmed.'
            )

        if Prescription.objects.filter(
            consultation=consultation
        ).exists():

            raise serializers.ValidationError(
                'Prescription already exists.'
            )

        return consultation

    @transaction.atomic
    def create(self, validated_data):

        items_data = validated_data.pop('items')

        prescription = Prescription.objects.create(
            **validated_data
        )

        for item_data in items_data:

            PrescriptionItem.objects.create(
                prescription=prescription,
                **item_data
            )

        return prescription


class PrescriptionResponseSerializer(
    serializers.ModelSerializer
):

    items = PrescriptionItemSerializer(
        many=True,
        read_only=True
    )

    patient_name = serializers.SerializerMethodField()

    doctor_name = serializers.SerializerMethodField()

    patient_code = serializers.CharField(
        source='consultation.appointment.patient.patient_id',
        read_only=True
    )

    appointment_id = serializers.IntegerField(
        source='consultation.appointment_id',
        read_only=True
    )

    class Meta:
        model = Prescription

        fields = [
            'id',
            'consultation',
            'appointment_id',
            'patient_name',
            'patient_code',
            'doctor_name',
            'instructions',
            'items',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields

    def get_patient_name(self, obj):

        user = obj.consultation.appointment.patient.user

        return user.get_full_name() or user.username

    def get_doctor_name(self, obj):

        user = obj.consultation.appointment.doctor.user

        return user.get_full_name() or user.username


class PrescriptionUpdateSerializer(
    serializers.ModelSerializer
):

    items = PrescriptionItemSerializer(
        many=True,
        allow_empty=False,
        required=False
    )

    class Meta:
        model = Prescription

        fields = [
            'instructions',
            'items',
        ]

    def validate(self, attrs):

        if 'items' in attrs:

            required_fields = [
                'medicine_name',
                'dosage',
                'frequency',
                'duration_days',
            ]

            for item in attrs['items']:

                for field in required_fields:

                    if field not in item:

                        raise serializers.ValidationError({
                            'items':
                                f'Each item requires {field}.'
                        })

        return attrs

    @transaction.atomic
    def update(self, instance, validated_data):

        items_data = validated_data.pop(
            'items',
            None
        )

        instance.instructions = validated_data.get(
            'instructions',
            instance.instructions
        )

        instance.save()

        if items_data is not None:

            instance.items.all().delete()

            for item_data in items_data:

                PrescriptionItem.objects.create(
                    prescription=instance,
                    **item_data
                )

        return instance