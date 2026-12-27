from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import PermissionDenied

from django.shortcuts import get_object_or_404
from django.db import transaction, IntegrityError

from accounts.permissions import (
    IsDoctor,
    CanViewPrescription
)

from appointments.models import Appointment

from .models import Prescription

from .serializers import (
    PrescriptionCreateSerializer,
    PrescriptionResponseSerializer,
    PrescriptionUpdateSerializer
)


def get_prescription_queryset(user):

    queryset = Prescription.objects.select_related(
        'consultation__appointment__patient__user',
        'consultation__appointment__doctor__user'
    ).prefetch_related('items')

    if user.role == 'admin':

        return queryset

    if user.role == 'doctor':

        return queryset.filter(
            consultation__appointment__doctor__user=user
        )

    if user.role == 'patient':

        return queryset.filter(
            consultation__appointment__patient__user=user,
            consultation__appointment__status='completed'
        )

    raise PermissionDenied(
        'You cannot access prescriptions.'
    )


class PrescriptionCreateAPIView(APIView):

    permission_classes = [IsDoctor]

    def post(self, request):

        try:

            with transaction.atomic():

                serializer = PrescriptionCreateSerializer(
                    data=request.data,
                    context={'request': request}
                )

                if not serializer.is_valid():

                    return Response({
                        'success': False,
                        'errors': serializer.errors
                    }, status=status.HTTP_400_BAD_REQUEST)

                consultation = serializer.validated_data[
                    'consultation'
                ]

                appointment = get_object_or_404(
                    Appointment.objects.select_for_update(),
                    id=consultation.appointment_id,
                    doctor__user=request.user
                )

                if appointment.status != 'confirmed':

                    return Response({
                        'success': False,
                        'message':
                            'Appointment must be confirmed.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                if Prescription.objects.filter(
                    consultation=consultation
                ).exists():

                    return Response({
                        'success': False,
                        'message':
                            'Prescription already exists.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                prescription = serializer.save()

                response_serializer = (
                    PrescriptionResponseSerializer(
                        prescription
                    )
                )

                return Response({
                    'success': True,
                    'message':
                        'Prescription created successfully.',
                    'data': response_serializer.data
                }, status=status.HTTP_201_CREATED)

        except IntegrityError:

            return Response({
                'success': False,
                'message':
                    'Prescription creation conflict.'
            }, status=status.HTTP_409_CONFLICT)


class PrescriptionListAPIView(APIView):

    permission_classes = [CanViewPrescription]

    def get(self, request):

        prescriptions = get_prescription_queryset(
            request.user
        )

        serializer = PrescriptionResponseSerializer(
            prescriptions,
            many=True
        )

        return Response({
            'success': True,
            'message':
                'Prescriptions fetched successfully.',
            'data': serializer.data
        }, status=status.HTTP_200_OK)


class PrescriptionDetailAPIView(APIView):

    def get_permissions(self):

        if self.request.method == 'PATCH':

            return [IsDoctor()]

        return [CanViewPrescription()]

    def get(self, request, id):

        prescription = get_object_or_404(
            get_prescription_queryset(request.user),
            id=id
        )

        serializer = PrescriptionResponseSerializer(
            prescription
        )

        return Response({
            'success': True,
            'message':
                'Prescription fetched successfully.',
            'data': serializer.data
        }, status=status.HTTP_200_OK)

    @transaction.atomic
    def patch(self, request, id):

        prescription = get_object_or_404(
            get_prescription_queryset(request.user),
            id=id
        )

        appointment = get_object_or_404(
            Appointment.objects.select_for_update(),
            id=prescription.consultation.appointment_id,
            doctor__user=request.user
        )

        if appointment.status != 'confirmed':

            return Response({
                'success': False,
                'message':
                    'This prescription cannot be updated.'
            }, status=status.HTTP_400_BAD_REQUEST)

        prescription = get_object_or_404(
            Prescription.objects.select_for_update(),
            id=id
        )

        serializer = PrescriptionUpdateSerializer(
            prescription,
            data=request.data,
            partial=True
        )

        if not serializer.is_valid():

            return Response({
                'success': False,
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        prescription = serializer.save()

        response_serializer = (
            PrescriptionResponseSerializer(
                prescription
            )
        )

        return Response({
            'success': True,
            'message':
                'Prescription updated successfully.',
            'data': response_serializer.data
        }, status=status.HTTP_200_OK)