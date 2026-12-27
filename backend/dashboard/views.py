from datetime import datetime

from django.db.models import Q
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from accounts.permissions import (
    IsAdmin,
    IsDoctor,
    IsReceptionist,
    IsPatient
)

from patients.models import PatientProfile
from doctors.models import DoctorProfile
from appointments.models import Appointment
from prescriptions.models import Prescription
from billing.models import Bill

from appointments.serializers import (
    AppointmentResponseSerializer
)

from prescriptions.serializers import (
    PrescriptionResponseSerializer
)
class AdminDashboardAPIView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request):

        today = timezone.localdate()

        data = {
            'total_patients': PatientProfile.objects.filter(
                user__is_active=True
            ).count(),

            'total_doctors': DoctorProfile.objects.filter(
                user__is_active=True
            ).count(),

            'total_appointments': Appointment.objects.count(),

            'today_appointments': Appointment.objects.filter(
                appointment_date=today
            ).count()
        }

        return Response({
            'success': True,
            'message': 'Admin dashboard fetched successfully.',
            'data': data
        }, status=status.HTTP_200_OK)
def appointment_queryset():

    return Appointment.objects.select_related(
        'patient__user',
        'doctor__user',
        'doctor__department',
        'booked_by'
    )


def get_upcoming_appointments(queryset):

    now = timezone.localtime()
    today = now.date()
    current_time = now.time()

    return queryset.filter(
        Q(appointment_date__gt=today)
        |
        Q(
            appointment_date=today,
            appointment_time__gte=current_time
        ),
        status__in=['pending', 'confirmed']
    ).order_by(
        'appointment_date',
        'appointment_time'
    )

class DoctorDashboardAPIView(APIView):

    permission_classes = [IsDoctor]

    def get(self, request):

        today = timezone.localdate()

        appointments = appointment_queryset().filter(
            doctor__user=request.user
        )

        upcoming = get_upcoming_appointments(
            appointments
        )

        today_appointments = appointments.filter(
            appointment_date=today
        ).exclude(
            status='cancelled'
        )

        total_patients = appointments.exclude(
            status='cancelled'
        ).values(
            'patient_id'
        ).distinct().count()

        data = {
            'today_appointments': today_appointments.count(),

            'total_patients': total_patients,

            'upcoming_appointments': upcoming.count(),

            'today_appointment_list':
                AppointmentResponseSerializer(
                    today_appointments,
                    many=True
                ).data,

            'upcoming_appointment_list':
                AppointmentResponseSerializer(
                    upcoming[:5],
                    many=True
                ).data
        }

        return Response({
            'success': True,
            'message': 'Doctor dashboard fetched successfully.',
            'data': data
        }, status=status.HTTP_200_OK)

class ReceptionistDashboardAPIView(APIView):

    permission_classes = [IsReceptionist]

    def get(self, request):

        today = timezone.localdate()

        today_appointments = appointment_queryset().filter(
            appointment_date=today
        ).exclude(
            status='cancelled'
        )

        data = {
            'today_appointments': today_appointments.count(),

            'today_registrations': PatientProfile.objects.filter(
                created_at__date=today
            ).count(),

            'total_patients': PatientProfile.objects.filter(
                user__is_active=True
            ).count(),

            'pending_bills': Bill.objects.filter(
                payment_status='pending'
            ).count(),

            'paid_bills': Bill.objects.filter(
                payment_status='paid'
            ).count(),

            'today_appointment_list':
                AppointmentResponseSerializer(
                    today_appointments,
                    many=True
                ).data
        }

        return Response({
            'success': True,
            'message': 'Receptionist dashboard fetched successfully.',
            'data': data
        }, status=status.HTTP_200_OK)
class PatientDashboardAPIView(APIView):

    permission_classes = [IsPatient]

    def get(self, request):

        now = timezone.localtime()
        today = now.date()
        current_time = now.time()

        appointments = appointment_queryset().filter(
            patient__user=request.user
        )

        upcoming = get_upcoming_appointments(
            appointments
        )

        previous = appointments.filter(
            Q(status__in=['completed', 'cancelled'])
            |
            Q(appointment_date__lt=today)
            |
            Q(
                appointment_date=today,
                appointment_time__lt=current_time
            )
        ).order_by(
            '-appointment_date',
            '-appointment_time'
        )

        prescriptions = Prescription.objects.filter(
            consultation__appointment__patient__user=request.user,
            consultation__appointment__status='completed'
        ).select_related(
            'consultation__appointment__patient__user',
            'consultation__appointment__doctor__user'
        ).prefetch_related(
            'items'
        ).order_by('-created_at')

        data = {
            'upcoming_appointments': upcoming.count(),

            'previous_appointments': previous.count(),

            'total_prescriptions': prescriptions.count(),

            'upcoming_appointment_list':
                AppointmentResponseSerializer(
                    upcoming[:5],
                    many=True
                ).data,

            'previous_appointment_list':
                AppointmentResponseSerializer(
                    previous[:5],
                    many=True
                ).data,

            'recent_prescriptions':
                PrescriptionResponseSerializer(
                    prescriptions[:5],
                    many=True
                ).data
        }

        return Response({
            'success': True,
            'message': 'Patient dashboard fetched successfully.',
            'data': data
        }, status=status.HTTP_200_OK)