
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import *
from .serializers import *
from patients.serializers import *
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from .permissions import *
from django.db import transaction, IntegrityError
from django.db.models import Q
from django.shortcuts import get_object_or_404
from .models import User

# Create your views here.
class RegisterAPIView(APIView):


    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):

        serializer = PatientRegistrationSerializer(
            data=request.data
        )

        if serializer.is_valid():

            patient = serializer.save()

            response_serializer = PatientResponseSerializer(
                patient
            )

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

class LoginAPIView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):

        serializer = LoginSerializer(data=request.data)

        if serializer.is_valid():

            username = serializer.validated_data['username']
            password = serializer.validated_data['password']

            user = authenticate(
                request=request,
                username=username,
                password=password
            )

            if user is not None:

                token, created = Token.objects.get_or_create(
                    user=user
                )

                return Response(
                    {
                        "success": True,
                        "message": "Login successful",
                        "token": token.key,
                        "user": {
                            "id": user.id,
                            "username": user.username,
                            "role": user.role
                        }
                    },
                    status=status.HTTP_200_OK
                )

            return Response(
                {
                    "success": False,
                    "message": "Invalid username or password"
                },
                status=status.HTTP_401_UNAUTHORIZED
            )

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

class MeAPIView(APIView):

    def get(self, request):

        serializer = UserSerializer(request.user)

        return Response(
            {
                "success": True,
                "message": "User details fetched successfully",
                "data": serializer.data
            },
            status=status.HTTP_200_OK
        )




class LogoutAPIView(APIView):

    def post(self, request):

        request.auth.delete()

        return Response(
            {
                "success": True,
                "message": "Logout successful"
            },
            status=status.HTTP_200_OK
        )

def receptionist_queryset():

    return User.objects.filter(
        role='receptionist',
        is_staff=False,
        is_superuser=False
    )


class ReceptionistListCreateAPIView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request):

        receptionists = receptionist_queryset().order_by('-id')

        search = request.query_params.get('search', '').strip()
        is_active = request.query_params.get('is_active')

        if search:

            receptionists = receptionists.filter(
                Q(username__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(email__icontains=search)
            )

        if is_active is not None:

            if is_active.lower() not in ['true', 'false']:

                return Response(
                    {
                        'success': False,
                        'message': 'is_active must be true or false'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            receptionists = receptionists.filter(
                is_active=is_active.lower() == 'true'
            )

        serializer = ReceptionistResponseSerializer(
            receptionists,
            many=True
        )

        return Response({
            'success': True,
            'message': 'Receptionists fetched successfully',
            'data': serializer.data
        })

    def post(self, request):

        serializer = ReceptionistCreateSerializer(
            data=request.data
        )

        if not serializer.is_valid():

            return Response(
                {
                    'success': False,
                    'errors': serializer.errors
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            with transaction.atomic():
                receptionist = serializer.save()

        except IntegrityError:

            return Response(
                {
                    'success': False,
                    'message': 'Unable to create account. Username may already exist.'
                },
                status=status.HTTP_409_CONFLICT
            )

        return Response(
            {
                'success': True,
                'message': 'Receptionist created successfully',
                'data': ReceptionistResponseSerializer(
                    receptionist
                ).data
            },
            status=status.HTTP_201_CREATED
        )


class ReceptionistDetailAPIView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request, pk):

        receptionist = get_object_or_404(
            receptionist_queryset(),
            pk=pk
        )

        return Response({
            'success': True,
            'message': 'Receptionist details fetched successfully',
            'data': ReceptionistResponseSerializer(
                receptionist
            ).data
        })

    @transaction.atomic
    def patch(self, request, pk):

        receptionist = get_object_or_404(
            receptionist_queryset().select_for_update(),
            pk=pk
        )

        serializer = ReceptionistUpdateSerializer(
            receptionist,
            data=request.data,
            partial=True
        )

        if not serializer.is_valid():

            return Response(
                {
                    'success': False,
                    'errors': serializer.errors
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        receptionist = serializer.save()

        return Response({
            'success': True,
            'message': 'Receptionist updated successfully',
            'data': ReceptionistResponseSerializer(
                receptionist
            ).data
        })

    @transaction.atomic
    def delete(self, request, pk):

        receptionist = get_object_or_404(
            receptionist_queryset().select_for_update(),
            pk=pk
        )

        receptionist.is_active = False
        receptionist.save(update_fields=['is_active'])

        Token.objects.filter(user=receptionist).delete()

        return Response({
            'success': True,
            'message': 'Receptionist deactivated successfully'
        })


class ReceptionistStatusAPIView(APIView):

    permission_classes = [IsAdmin]

    @transaction.atomic
    def patch(self, request, pk):

        receptionist = get_object_or_404(
            receptionist_queryset().select_for_update(),
            pk=pk
        )

        serializer = ReceptionistStatusSerializer(
            data=request.data
        )

        if not serializer.is_valid():

            return Response(
                {
                    'success': False,
                    'errors': serializer.errors
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        receptionist.is_active = serializer.validated_data[
            'is_active'
        ]

        receptionist.save(update_fields=['is_active'])

        if not receptionist.is_active:

            Token.objects.filter(
                user=receptionist
            ).delete()

        return Response({
            'success': True,
            'message': (
                'Receptionist activated successfully'
                if receptionist.is_active
                else 'Receptionist deactivated successfully'
            ),
            'data': ReceptionistResponseSerializer(
                receptionist
            ).data
        })