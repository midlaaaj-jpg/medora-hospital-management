
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import *
from .serializers import *
from patients.serializers import *
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from .permissions import *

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