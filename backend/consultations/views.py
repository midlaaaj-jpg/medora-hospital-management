from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import PermissionDenied

from django.shortcuts import get_object_or_404
from django.db import transaction, IntegrityError

from accounts.permissions import (
    IsDoctor,
    CanViewConsultation
)

from appointments.models import Appointment

from .models import Consultation

from .serializers import (
    ConsultationCreateSerializer,
    ConsultationResponseSerializer,
    PatientConsultationSerializer,
    ConsultationUpdateSerializer
)


def get_consultation_queryset(user):

    queryset = Consultation.objects.select_related(
        'appointment__patient__user',
        'appointment__doctor__user'
    )

    if user.role == 'admin':
        return queryset

    if user.role == 'doctor':
        return queryset.filter(
            appointment__doctor__user=user
        )

    if user.role == 'patient':
        return queryset.filter(
            appointment__patient__user=user,
            appointment__status='completed'
        )

    raise PermissionDenied(
        'You cannot access consultations.'
    )


def get_response_serializer(user):

    if user.role == 'patient':
        return PatientConsultationSerializer

    return ConsultationResponseSerializer


class ConsultationCreateAPIView(APIView):

    permission_classes = [IsDoctor]

    def post(self, request):

        try:

            with transaction.atomic():

                serializer = ConsultationCreateSerializer(
                    data=request.data,
                    context={'request': request}
                )

                if not serializer.is_valid():

                    return Response({
                        'success': False,
                        'errors': serializer.errors
                    }, status=status.HTTP_400_BAD_REQUEST)

                appointment = get_object_or_404(
                    Appointment.objects.select_for_update(),
                    id=serializer.validated_data[
                        'appointment'
                    ].id,
                    doctor__user=request.user
                )

                if appointment.status != 'confirmed':

                    return Response({
                        'success': False,
                        'message':
                            'Appointment must be confirmed.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                consultation = serializer.save(
                    appointment=appointment
                )

                response_serializer = (
                    ConsultationResponseSerializer(
                        consultation
                    )
                )

                return Response({
                    'success': True,
                    'message':
                        'Consultation created successfully.',
                    'data': response_serializer.data
                }, status=status.HTTP_201_CREATED)

        except IntegrityError:

            return Response({
                'success': False,
                'message':
                    'Consultation creation conflict.'
            }, status=status.HTTP_409_CONFLICT)


class ConsultationListAPIView(APIView):

    permission_classes = [CanViewConsultation]

    def get(self, request):

        consultations = get_consultation_queryset(
            request.user
        )

        serializer_class = get_response_serializer(
            request.user
        )

        serializer = serializer_class(
            consultations,
            many=True
        )

        return Response({
            'success': True,
            'message':
                'Consultations fetched successfully.',
            'data': serializer.data
        }, status=status.HTTP_200_OK)


class ConsultationDetailAPIView(APIView):

    def get_permissions(self):

        if self.request.method == 'PATCH':
            return [IsDoctor()]

        return [CanViewConsultation()]

    def get(self, request, id):

        consultation = get_object_or_404(
            get_consultation_queryset(request.user),
            id=id
        )

        serializer_class = get_response_serializer(
            request.user
        )

        serializer = serializer_class(consultation)

        return Response({
            'success': True,
            'message':
                'Consultation fetched successfully.',
            'data': serializer.data
        }, status=status.HTTP_200_OK)

    @transaction.atomic
    def patch(self, request, id):

        consultation = get_object_or_404(
            get_consultation_queryset(request.user),
            id=id
        )

        appointment = get_object_or_404(
            Appointment.objects.select_for_update(),
            id=consultation.appointment_id
        )

        if appointment.status != 'confirmed':

            return Response({
                'success': False,
                'message':
                    'This consultation cannot be updated.'
            }, status=status.HTTP_400_BAD_REQUEST)

        consultation = get_object_or_404(
            Consultation.objects.select_for_update(),
            id=id
        )

        serializer = ConsultationUpdateSerializer(
            consultation,
            data=request.data,
            partial=True
        )

        if not serializer.is_valid():

            return Response({
                'success': False,
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        consultation = serializer.save()

        response_serializer = (
            ConsultationResponseSerializer(
                consultation
            )
        )

        return Response({
            'success': True,
            'message':
                'Consultation updated successfully.',
            'data': response_serializer.data
        }, status=status.HTTP_200_OK)