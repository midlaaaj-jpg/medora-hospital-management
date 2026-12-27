from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from django.shortcuts import get_object_or_404
from django.db import transaction, IntegrityError
from django.utils import timezone

from datetime import date

from accounts.permissions import CanBookAppointment
from doctors.models import DoctorProfile

from .services import get_available_slots

from .serializers import (
    AppointmentBookingSerializer,
    AppointmentResponseSerializer
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied

from django.db.models import Q
from datetime import datetime

from accounts.permissions import IsAdminOrReceptionist

from .models import Appointment

from .serializers import (
    AppointmentStatusSerializer,
    AppointmentRescheduleSerializer
)

class AvailableSlotsAPIView(APIView):

    permission_classes = [CanBookAppointment]

    def get(self, request, doctor_id):

        doctor = get_object_or_404(
            DoctorProfile.objects.select_related(
                'user',
                'department'
            ).filter(
                is_available=True,
                user__is_active=True,
                department__is_active=True
            ),
            id=doctor_id
        )

        date_value = request.query_params.get('date')

        if not date_value:
            return Response({
                'success': False,
                'message': 'Date is required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            appointment_date = date.fromisoformat(
                date_value
            )

        except ValueError:
            return Response({
                'success': False,
                'message': 'Use YYYY-MM-DD date format.'
            }, status=status.HTTP_400_BAD_REQUEST)

        if appointment_date < timezone.localdate():
            return Response({
                'success': False,
                'message': 'Past dates are not allowed.'
            }, status=status.HTTP_400_BAD_REQUEST)

        slots = get_available_slots(
            doctor,
            appointment_date
        )

        return Response({
            'success': True,
            'doctor_id': doctor.id,
            'date': appointment_date,
            'available_slots': slots
        }, status=status.HTTP_200_OK)


class AppointmentBookingAPIView(APIView):

    permission_classes = [CanBookAppointment]

    def post(self, request):

        try:
            with transaction.atomic():

                serializer = AppointmentBookingSerializer(
                    data=request.data,
                    context={'request': request}
                )

                if not serializer.is_valid():
                    return Response({
                        'success': False,
                        'errors': serializer.errors
                    }, status=status.HTTP_400_BAD_REQUEST)

                doctor = get_object_or_404(
                    DoctorProfile.objects.select_for_update(),
                    id=serializer.validated_data['doctor'].id
                )

                slots = get_available_slots(
                    doctor,
                    serializer.validated_data[
                        'appointment_date'
                    ]
                )

                selected_time = serializer.validated_data[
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
                    return Response({
                        'success': False,
                        'message': 'Time slot is unavailable.'
                    }, status=status.HTTP_409_CONFLICT)

                appointment = serializer.save(
                    doctor=doctor,
                    slot_duration=selected_slot[
                        'slot_duration'
                    ]
                )

                response_serializer = (
                    AppointmentResponseSerializer(
                        appointment
                    )
                )

                return Response({
                    'success': True,
                    'message': 'Appointment booked successfully.',
                    'data': response_serializer.data
                }, status=status.HTTP_201_CREATED)

        except IntegrityError:
            return Response({
                'success': False,
                'message': 'Booking conflict. Please try again.'
            }, status=status.HTTP_409_CONFLICT)
def get_appointment_queryset(user):

    queryset = Appointment.objects.select_related(
        'patient__user',
        'doctor__user',
        'doctor__department',
        'booked_by'
    )

    if user.role in ['admin', 'receptionist']:
        return queryset

    if user.role == 'doctor':
        return queryset.filter(
            doctor__user=user
        )

    if user.role == 'patient':
        return queryset.filter(
            patient__user=user
        )

    raise PermissionDenied(
        'You cannot access appointments.'
    )
class AppointmentListAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        appointments = get_appointment_queryset(
            request.user
        )

        appointment_status = request.query_params.get(
            'status'
        )

        date_value = request.query_params.get('date')

        doctor_id = request.query_params.get('doctor')

        search = request.query_params.get(
            'search', ''
        ).strip()

        if appointment_status is not None:

            if appointment_status not in dict(
                Appointment.STATUS_CHOICES
            ):
                return Response({
                    'success': False,
                    'message': 'Invalid appointment status.'
                }, status=status.HTTP_400_BAD_REQUEST)

            appointments = appointments.filter(
                status=appointment_status
            )

        if date_value is not None:

            try:
                appointment_date = date.fromisoformat(
                    date_value
                )

            except ValueError:
                return Response({
                    'success': False,
                    'message': 'Invalid date format.'
                }, status=status.HTTP_400_BAD_REQUEST)

            appointments = appointments.filter(
                appointment_date=appointment_date
            )

        if doctor_id is not None:

            try:
                doctor_id = int(doctor_id)

                if doctor_id <= 0:
                    raise ValueError

            except ValueError:
                return Response({
                    'success': False,
                    'message': 'Invalid doctor ID.'
                }, status=status.HTTP_400_BAD_REQUEST)

            appointments = appointments.filter(
                doctor_id=doctor_id
            )

        if search:

            appointments = appointments.filter(

                Q(patient__user__first_name__icontains=search)
                |
                Q(patient__user__last_name__icontains=search)
                |
                Q(patient__patient_id__icontains=search)
                |
                Q(doctor__user__first_name__icontains=search)
                |
                Q(doctor__user__last_name__icontains=search)

            )

        serializer = AppointmentResponseSerializer(
            appointments,
            many=True
        )

        return Response({
            'success': True,
            'message': 'Appointments fetched successfully.',
            'data': serializer.data
        }, status=status.HTTP_200_OK)

class AppointmentDetailAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, id):

        appointments = get_appointment_queryset(
            request.user
        )

        appointment = get_object_or_404(
            appointments,
            id=id
        )

        serializer = AppointmentResponseSerializer(
            appointment
        )

        return Response({
            'success': True,
            'message': 'Appointment details fetched successfully.',
            'data': serializer.data
        }, status=status.HTTP_200_OK)

class AppointmentStatusAPIView(APIView):

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def patch(self, request, id):

        appointments = get_appointment_queryset(
            request.user
        )

        appointment = get_object_or_404(
            appointments.select_for_update(),
            id=id
        )

        serializer = AppointmentStatusSerializer(
            data=request.data
        )

        if not serializer.is_valid():
            return Response({
                'success': False,
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        new_status = serializer.validated_data['status']

        role = request.user.role

        allowed_statuses = {
            'admin': ['confirmed', 'cancelled'],
            'receptionist': ['confirmed', 'cancelled'],
            'doctor': ['completed', 'cancelled'],
            'patient': ['cancelled']
        }

        if new_status not in allowed_statuses.get(
            role, []
        ):
            raise PermissionDenied(
                'You cannot perform this status change.'
            )

        allowed_transitions = {
            'pending': ['confirmed', 'cancelled'],
            'confirmed': ['completed', 'cancelled'],
            'completed': [],
            'cancelled': []
        }

        if new_status not in allowed_transitions[
            appointment.status
        ]:
            return Response({
                'success': False,
                'message': 'Invalid appointment status transition.'
            }, status=status.HTTP_400_BAD_REQUEST)

        appointment_datetime = timezone.make_aware(
            datetime.combine(
                appointment.appointment_date,
                appointment.appointment_time
            )
        )

        if (
            new_status == 'completed'
            and appointment_datetime > timezone.now()
        ):
            return Response({
                'success': False,
                'message': 'Future appointments cannot be completed.'
            }, status=status.HTTP_400_BAD_REQUEST)

        if (
            new_status == 'confirmed'
            and appointment_datetime <= timezone.now()
        ):
            return Response({
                'success': False,
                'message': 'Past appointments cannot be confirmed.'
            }, status=status.HTTP_400_BAD_REQUEST)

        if (
            new_status == 'completed'
            and not hasattr(appointment, 'consultation')
        ):

            return Response({
                'success': False,
                'message':
                    'Create a consultation before completing.'
            }, status=status.HTTP_400_BAD_REQUEST)

        if (
            new_status == 'cancelled'
            and hasattr(appointment, 'consultation')
        ):

            return Response({
                'success': False,
                'message':
                    'Appointment already has a consultation.'
            }, status=status.HTTP_400_BAD_REQUEST)

        appointment.status = new_status

        appointment.save(
            update_fields=['status', 'updated_at']
        )

        response_serializer = (
            AppointmentResponseSerializer(appointment)
        )

        return Response({
            'success': True,
            'message': 'Appointment status updated successfully.',
            'data': response_serializer.data
        }, status=status.HTTP_200_OK)

class AppointmentRescheduleAPIView(APIView):

    permission_classes = [IsAdminOrReceptionist]

    def patch(self, request, id):

        try:

            with transaction.atomic():

                appointment = get_object_or_404(
                    Appointment,
                    id=id
                )

                doctor = get_object_or_404(
                    DoctorProfile.objects.select_for_update(),
                    id=appointment.doctor_id
                )

                appointment = get_object_or_404(
                    Appointment.objects.select_for_update(),
                    id=id
                )

                appointment.doctor = doctor

                serializer = AppointmentRescheduleSerializer(
                    appointment,
                    data=request.data
                )

                if not serializer.is_valid():

                    return Response({
                        'success': False,
                        'errors': serializer.errors
                    }, status=status.HTTP_400_BAD_REQUEST)

                appointment = serializer.save()

                response_serializer = (
                    AppointmentResponseSerializer(
                        appointment
                    )
                )

                return Response({
                    'success': True,
                    'message': 'Appointment rescheduled successfully.',
                    'data': response_serializer.data
                }, status=status.HTTP_200_OK)

        except IntegrityError:

            return Response({
                'success': False,
                'message': 'Booking conflict. Please try again.'
            }, status=status.HTTP_409_CONFLICT)