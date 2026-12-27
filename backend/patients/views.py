from django.shortcuts import render

# Create your views here.
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Q
from accounts.permissions import IsAdminOrReceptionist
from .models import PatientProfile
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied
from .serializers import (
    PatientRegistrationSerializer,
    PatientResponseSerializer,
    PatientBasicSerializer,
)
from accounts.permissions import IsPatient
from .serializers import PatientOwnUpdateSerializer
from accounts.permissions import IsAdmin
from .serializers import PatientUpdateSerializer
from django.db import transaction
from rest_framework.authtoken.models import Token
from .serializers import PatientChangePasswordSerializer
from accounts.permissions import IsDoctor

from appointments.models import Appointment

from consultations.models import Consultation

from consultations.serializers import (
    PatientConsultationSerializer
)

from prescriptions.models import Prescription

from prescriptions.serializers import (
    PrescriptionResponseSerializer
)

from .serializers import DoctorPatientDetailSerializer

from django.shortcuts import get_object_or_404
def get_patient_queryset(user):

    queryset = PatientProfile.objects.select_related(
        'user'
    ).order_by('-created_at')

    if user.role == 'admin':
        return queryset

    if user.role == 'receptionist':
        return queryset.filter(user__is_active=True)

    raise PermissionDenied(
        "You do not have permission to access patients."
    )
class PatientRegistrationAPIView(APIView):

    permission_classes = [IsAdminOrReceptionist]

    def post(self, request):

        serializer = PatientRegistrationSerializer(
            data=request.data
        )

        if serializer.is_valid():

            patient = serializer.save()

            if request.user.role == 'admin':
                response_serializer = PatientResponseSerializer(patient)
            else:
                response_serializer = PatientBasicSerializer(patient)

            return Response(
                {
                    "success": True,
                    "message": "Patient registered successfully",
                    "data": response_serializer.data
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

class PatientListAPIView(APIView):

    permission_classes = [IsAdminOrReceptionist]

    def get(self, request):

        patients = get_patient_queryset(request.user)

        search = request.query_params.get('search', '').strip()
        gender = request.query_params.get('gender')
        blood_group = request.query_params.get('blood_group')
        is_active = request.query_params.get('is_active')

        if search:
            patients = patients.filter(
                Q(user__first_name__icontains=search) |
                Q(user__last_name__icontains=search) |
                Q(patient_id__icontains=search) |
                Q(contact__icontains=search)
            )

        if gender is not None:

            if gender not in dict(PatientProfile.GENDER_CHOICES):
                return Response(
                    {
                        "success": False,
                        "message": "Invalid gender."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            patients = patients.filter(gender=gender)

        if blood_group is not None:

            if blood_group not in dict(
                PatientProfile.BLOOD_GROUP_CHOICES
            ):
                return Response(
                    {
                        "success": False,
                        "message": "Invalid blood group."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            patients = patients.filter(
                blood_group=blood_group
            )

        if is_active is not None:

            if is_active.lower() not in ['true', 'false']:
                return Response(
                    {
                        "success": False,
                        "message": "is_active must be true or false."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            if (
                request.user.role != 'admin'
                and is_active.lower() == 'false'
            ):
                raise PermissionDenied(
                    "Only admins can access inactive patients."
                )

            patients = patients.filter(
                user__is_active=is_active.lower() == 'true'
            )

        if request.user.role == 'admin':
            serializer = PatientResponseSerializer(
                patients,
                many=True
            )
        else:
            serializer = PatientBasicSerializer(
                patients,
                many=True
            )

        return Response(
            {
                "success": True,
                "message": "Patients fetched successfully",
                "data": serializer.data
            },
            status=status.HTTP_200_OK
        )

class PatientDetailAPIView(APIView):

    def get_permissions(self):

        if self.request.method == 'DELETE':
            return [IsAdmin()]

        return [IsAdminOrReceptionist()]

    def get(self, request, id):

        patients = get_patient_queryset(request.user)

        patient = get_object_or_404(patients, id=id)

        if request.user.role == 'admin':
            serializer = PatientResponseSerializer(patient)
        else:
            serializer = PatientBasicSerializer(patient)

        return Response(
            {
                "success": True,
                "message": "Patient details fetched successfully",
                "data": serializer.data
            },
            status=status.HTTP_200_OK
        )

    def put(self, request, id):

        return self.update_patient(
            request, id, partial=False
        )

    def patch(self, request, id):

        return self.update_patient(
            request, id, partial=True
        )

    def update_patient(self, request, id, partial):

        patients = get_patient_queryset(request.user)

        patient = get_object_or_404(patients, id=id)

        serializer = PatientUpdateSerializer(
            patient,
            data=request.data,
            partial=partial
        )

        if serializer.is_valid():

            patient = serializer.save()

            if request.user.role == 'admin':
                response_serializer = PatientResponseSerializer(
                    patient
                )
            else:
                response_serializer = PatientBasicSerializer(
                    patient
                )

            return Response(
                {
                    "success": True,
                    "message": "Patient updated successfully",
                    "data": response_serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    @transaction.atomic
    def delete(self, request, id):

        patients = get_patient_queryset(request.user)

        patient = get_object_or_404(patients, id=id)

        user = patient.user

        user.is_active = False

        user.save(update_fields=['is_active'])

        Token.objects.filter(user=user).delete()

        return Response(
            {
                "success": True,
                "message": "Patient deactivated successfully"
            },
            status=status.HTTP_200_OK
        )

class PatientOwnProfileAPIView(APIView):

        permission_classes = [IsPatient]

        def get_patient(self, request):

            return get_object_or_404(
                PatientProfile.objects.select_related('user'),
                user=request.user
            )

        def get(self, request):

            patient = self.get_patient(request)

            serializer = PatientResponseSerializer(patient)

            return Response(
                {
                    "success": True,
                    "message": "Profile fetched successfully",
                    "data": serializer.data
                },
                status=status.HTTP_200_OK
            )

        def patch(self, request):

            patient = self.get_patient(request)

            serializer = PatientOwnUpdateSerializer(
                patient,
                data=request.data,
                partial=True
            )

            if serializer.is_valid():

                patient = serializer.save()

                response_serializer = PatientResponseSerializer(
                    patient
                )

                return Response(
                    {
                        "success": True,
                        "message": "Profile updated successfully",
                        "data": response_serializer.data
                    },
                    status=status.HTTP_200_OK
                )

            return Response(
                {
                    "success": False,
                    "errors": serializer.errors
                },
                status=status.HTTP_400_BAD_REQUEST
            )

class PatientChangePasswordAPIView(APIView):

    permission_classes = [IsPatient]

    @transaction.atomic
    def post(self, request):

        serializer = PatientChangePasswordSerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():

            user = request.user

            user.set_password(
                serializer.validated_data['new_password']
            )

            user.save(update_fields=['password'])

            Token.objects.filter(user=user).delete()

            return Response(
                {
                    "success": True,
                    "message": "Password changed successfully. Please login again."
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

class DoctorPatientDetailAPIView(APIView):

    permission_classes = [IsDoctor]

    def get(self, request, id):

        assigned_patient_ids = Appointment.objects.filter(
            doctor__user=request.user,
            status='confirmed'
        ).values_list(
            'patient_id',
            flat=True
        )

        patient = get_object_or_404(
            PatientProfile.objects.select_related(
                'user'
            ).filter(
                id__in=assigned_patient_ids
            ),
            id=id
        )

        consultations = Consultation.objects.filter(
            appointment__patient=patient,
            appointment__status='completed'
        ).select_related(
            'appointment__patient__user',
            'appointment__doctor__user'
        ).order_by('-created_at')

        prescriptions = Prescription.objects.filter(
            consultation__appointment__patient=patient,
            consultation__appointment__status='completed'
        ).select_related(
            'consultation__appointment__patient__user',
            'consultation__appointment__doctor__user'
        ).prefetch_related(
            'items'
        ).order_by('-created_at')

        data = {
            'patient': DoctorPatientDetailSerializer(
                patient
            ).data,

            'consultation_history':
                PatientConsultationSerializer(
                    consultations,
                    many=True
                ).data,

            'prescription_history':
                PrescriptionResponseSerializer(
                    prescriptions,
                    many=True
                ).data
        }

        return Response({
            'success': True,
            'message': 'Patient medical history fetched successfully.',
            'data': data
        }, status=status.HTTP_200_OK)