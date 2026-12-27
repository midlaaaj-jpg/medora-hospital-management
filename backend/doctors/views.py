
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.db import IntegrityError, transaction

from .models import DoctorProfile, DoctorAvailability
from accounts.permissions import IsAdmin

from .serializers import (
    DoctorRegistrationSerializer,
    DoctorResponseSerializer,
    DoctorPublicSerializer,
    DoctorUpdateSerializer,
    DoctorAvailabilitySerializer
)


class DoctorRegistrationAPIView(APIView):

    permission_classes = [IsAdmin]

    def post(self, request):

        serializer = DoctorRegistrationSerializer(
            data=request.data
        )

        if serializer.is_valid():

            doctor = serializer.save()

            response_serializer = DoctorResponseSerializer(
                doctor
            )

            return Response(
                {
                    "success": True,
                    "message": "Doctor registered successfully",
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


class DoctorListAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        # 1. Fetch doctors

        doctors = DoctorProfile.objects.select_related(
            'user',
            'department'
        ).order_by('id')

        role = request.user.role

        # 2. Role-based filtering

        if role == 'admin':
            serializer_class = DoctorResponseSerializer

        elif role == 'receptionist':
            serializer_class = DoctorPublicSerializer

        elif role == 'doctor':
            doctors = doctors.filter(
                user=request.user
            )
            serializer_class = DoctorResponseSerializer

        elif role == 'patient':
            doctors = doctors.filter(
                is_available=True,
                user__is_active=True,
                department__is_active=True
            )
            serializer_class = DoctorPublicSerializer

        else:
            return Response(
                {
                    "success": False,
                    "message": "Access denied"
                },
                status=status.HTTP_403_FORBIDDEN
            )

        # 3. Department filtering

        department = request.query_params.get(
            'department'
        )

        if department is not None:

            try:
                department_id = int(department)

                if department_id <= 0:
                    raise ValueError

            except ValueError:
                return Response(
                    {
                        "success": False,
                        "message": "Invalid department ID"
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            doctors = doctors.filter(
                department_id=department_id
            )

        # 4. Availability filtering

        availability = request.query_params.get(
            'is_available'
        )

        if availability is not None:

            availability = availability.lower()

            if availability == 'true':

                doctors = doctors.filter(
                    is_available=True
                )

                # Receptionist booking eligibility
                if role == 'receptionist':

                    doctors = doctors.filter(
                        user__is_active=True,
                        department__is_active=True
                    )

            elif availability == 'false':

                doctors = doctors.filter(
                    is_available=False
                )

            else:
                return Response(
                    {
                        "success": False,
                        "message": "is_available must be true or false"
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

        # 5. Search filtering

        search = request.query_params.get(
            'search', ''
        ).strip()

        if search:

            doctors = doctors.filter(
                Q(user__first_name__icontains=search) |
                Q(user__last_name__icontains=search) |
                Q(specialization__icontains=search) |
                Q(department__name__icontains=search)
            )

        # 6. Serializer initialization

        serializer = serializer_class(
            doctors,
            many=True
        )

        # 7. Return response

        return Response(
            {
                "success": True,
                "message": "Doctors fetched successfully",
                "data": serializer.data
            },
            status=status.HTTP_200_OK
        )


class DoctorDetailAPIView(APIView):

    def get_permissions(self):

        if self.request.method in [
            'GET', 'HEAD', 'OPTIONS'
        ]:
            return [IsAuthenticated()]

        return [IsAdmin()]

    def get(self, request, id):

        doctors = DoctorProfile.objects.select_related(
            'user',
            'department'
        )

        role = request.user.role

        if role == 'admin':
            serializer_class = DoctorResponseSerializer

        elif role == 'receptionist':
            serializer_class = DoctorPublicSerializer

        elif role == 'doctor':

            doctors = doctors.filter(
                user=request.user
            )

            serializer_class = DoctorResponseSerializer

        elif role == 'patient':

            doctors = doctors.filter(
                is_available=True,
                user__is_active=True,
                department__is_active=True
            )

            serializer_class = DoctorPublicSerializer

        else:
            return Response(
                {
                    "success": False,
                    "message": "Access denied"
                },
                status=status.HTTP_403_FORBIDDEN
            )

        doctor = get_object_or_404(
            doctors,
            id=id
        )

        serializer = serializer_class(doctor)

        return Response(
            {
                "success": True,
                "message": "Doctor details fetched successfully",
                "data": serializer.data
            },
            status=status.HTTP_200_OK
        )

    def put(self, request, id):

        return self.update_doctor(
            request,
            id,
            partial=False
        )

    def patch(self, request, id):

        return self.update_doctor(
            request,
            id,
            partial=True
        )

    def update_doctor(self, request, id, partial):

        doctor = get_object_or_404(
            DoctorProfile.objects.select_related(
                'user',
                'department'
            ),
            id=id
        )

        serializer = DoctorUpdateSerializer(
            doctor,
            data=request.data,
            partial=partial
        )

        if serializer.is_valid():

            doctor = serializer.save()

            response_serializer = DoctorResponseSerializer(
                doctor
            )

            return Response(
                {
                    "success": True,
                    "message": "Doctor updated successfully",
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

        doctor = get_object_or_404(
            DoctorProfile.objects.select_related(
                'user'
            ),
            id=id
        )

        doctor.is_available = False
        doctor.save()

        user = doctor.user
        user.is_active = False
        user.save()

        return Response(
            {
                "success": True,
                "message": "Doctor deactivated successfully"
            },
            status=status.HTTP_200_OK
        )


def get_availability_queryset(user):

    availabilities = DoctorAvailability.objects.select_related(
        'doctor__user',
        'doctor__department'
    )

    if user.role in ['admin', 'receptionist']:

        return availabilities

    elif user.role == 'doctor':

        return availabilities.filter(
            doctor__user=user
        )

    elif user.role == 'patient':

        return availabilities.filter(
            is_active=True,
            doctor__is_available=True,
            doctor__user__is_active=True,
            doctor__department__is_active=True
        )

    raise PermissionDenied("Access denied.")


class DoctorAvailabilityListCreateAPIView(APIView):

    def get_permissions(self):

        if self.request.method == 'POST':

            return [IsAdmin()]

        return [IsAuthenticated()]

    def get(self, request):

        availabilities = get_availability_queryset(
            request.user
        )

        doctor = request.query_params.get(
            'doctor'
        )

        if doctor is not None:

            try:

                doctor_id = int(doctor)

                if doctor_id <= 0:
                    raise ValueError

            except ValueError:

                return Response(
                    {
                        "success": False,
                        "message": "Invalid doctor ID"
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            availabilities = availabilities.filter(
                doctor_id=doctor_id
            )

        serializer = DoctorAvailabilitySerializer(
            availabilities,
            many=True
        )

        return Response(
            {
                "success": True,
                "message": "Doctor availabilities fetched successfully",
                "data": serializer.data
            },
            status=status.HTTP_200_OK
        )

    def post(self, request):

        serializer = DoctorAvailabilitySerializer(
            data=request.data
        )

        if serializer.is_valid():

            try:

                with transaction.atomic():
                    serializer.save()

            except IntegrityError:

                return Response(
                    {
                        "success": False,
                        "message": "Schedule conflicts with database constraints"
                    },
                    status=status.HTTP_409_CONFLICT
                )

            return Response(
                {
                    "success": True,
                    "message": "Doctor availability created successfully",
                    "data": serializer.data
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


class DoctorAvailabilityDetailAPIView(APIView):

    def get_permissions(self):

        if self.request.method in [
            'GET', 'HEAD', 'OPTIONS'
        ]:

            return [IsAuthenticated()]

        return [IsAdmin()]

    def get(self, request, id):

        availabilities = get_availability_queryset(
            request.user
        )

        availability = get_object_or_404(
            availabilities,
            id=id
        )

        serializer = DoctorAvailabilitySerializer(
            availability
        )

        return Response(
            {
                "success": True,
                "message": "Availability fetched successfully",
                "data": serializer.data
            },
            status=status.HTTP_200_OK
        )

    def put(self, request, id):

        return self.update_availability(
            request,
            id,
            partial=False
        )

    def patch(self, request, id):

        return self.update_availability(
            request,
            id,
            partial=True
        )

    def update_availability(
        self,
        request,
        id,
        partial
    ):

        availability = get_object_or_404(
            DoctorAvailability,
            id=id
        )

        serializer = DoctorAvailabilitySerializer(
            availability,
            data=request.data,
            partial=partial
        )

        if serializer.is_valid():

            try:

                with transaction.atomic():
                    serializer.save()

            except IntegrityError:

                return Response(
                    {
                        "success": False,
                        "message": "Schedule conflicts with database constraints"
                    },
                    status=status.HTTP_409_CONFLICT
                )

            return Response(
                {
                    "success": True,
                    "message": "Availability updated successfully",
                    "data": serializer.data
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

    def delete(self, request, id):

        availability = get_object_or_404(
            DoctorAvailability,
            id=id
        )

        availability.is_active = False

        availability.save(
            update_fields=['is_active']
        )

        return Response(
            {
                "success": True,
                "message": "Availability deactivated successfully"
            },
            status=status.HTTP_200_OK
        )
