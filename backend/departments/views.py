from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import IsAdmin
from .models import Department
from .serializers import DepartmentSerializer
from django.shortcuts import get_object_or_404
from django.db.models.deletion import ProtectedError
# Create your views here.
class DepartmentListCreateAPIView(APIView):

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdmin()]
        return [IsAuthenticated()]

    def get(self, request):
        departments = Department.objects.all().order_by('name')

        serializer = DepartmentSerializer(
            departments,
            many=True
        )

        return Response(
            {
                "success": True,
                "message": "Departments fetched successfully",
                "data": serializer.data
            },
            status=status.HTTP_200_OK
        )

    def post(self, request):
        serializer = DepartmentSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "success": True,
                    "message": "Department created successfully",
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

class DepartmentDetailAPIView(APIView):

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [IsAuthenticated()]
        return [IsAdmin()]

    def get_object(self, id):
        return get_object_or_404(Department, id=id)

    def get(self, request, id):
        department = self.get_object(id)
        serializer = DepartmentSerializer(department)

        return Response(
            {
                "success": True,
                "message": "Department fetched successfully",
                "data": serializer.data
            },
            status=status.HTTP_200_OK
        )

    def put(self, request, id):
        return self.update_department(request, id, partial=False)

    def patch(self, request, id):
        return self.update_department(request, id, partial=True)

    def update_department(self, request, id, partial):
        department = self.get_object(id)

        serializer = DepartmentSerializer(
            department,
            data=request.data,
            partial=partial
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "success": True,
                    "message": "Department updated successfully",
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
        department = self.get_object(id)

        try:
            department.delete()
        except ProtectedError:
            return Response(
                {
                    "success": False,
                    "message": "Department has related records and cannot be deleted"
                },
                status=status.HTTP_409_CONFLICT
            )

        return Response(
            {
                "success": True,
                "message": "Department deleted successfully"
            },
            status=status.HTTP_200_OK
        )