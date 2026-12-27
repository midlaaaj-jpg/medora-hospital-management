from django.db import transaction, IntegrityError
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import PermissionDenied

from accounts.permissions import (
    IsAdminOrReceptionist,
    CanViewBill
)

from appointments.models import Appointment
from .models import Bill
from .serializers import BillReceiptSerializer
from .serializers import (
    BillCreateSerializer,
    BillResponseSerializer,
    BillUpdateSerializer
)


def get_bill_queryset(user):

    queryset = Bill.objects.select_related(
        'appointment__patient__user',
        'appointment__doctor__user',
        'created_by'
    )

    if user.role in ['admin', 'receptionist']:
        return queryset

    if user.role == 'patient':
        return queryset.filter(
            appointment__patient__user=user
        )

    raise PermissionDenied(
        'You do not have permission to view bills.'
    )


class BillCreateAPIView(APIView):

    permission_classes = [IsAdminOrReceptionist]

    def post(self, request):

        try:
            with transaction.atomic():

                serializer = BillCreateSerializer(
                    data=request.data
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
                    ].id
                )

                if appointment.status != 'completed':
                    return Response({
                        'success': False,
                        'message': 'Appointment must be completed.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                if Bill.objects.filter(
                    appointment=appointment
                ).exists():
                    return Response({
                        'success': False,
                        'message': 'Bill already exists.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                bill = serializer.save(
                    appointment=appointment,
                    consultation_fee=(
                        appointment.doctor.consultation_fee
                    ),
                    created_by=request.user,
                    payment_status='pending'
                )

                return Response({
                    'success': True,
                    'message': 'Bill created successfully.',
                    'data': BillResponseSerializer(bill).data
                }, status=status.HTTP_201_CREATED)

        except IntegrityError:

            return Response({
                'success': False,
                'message': 'Bill creation conflict.'
            }, status=status.HTTP_409_CONFLICT)


class BillListAPIView(APIView):

    permission_classes = [CanViewBill]

    def get(self, request):

        queryset = get_bill_queryset(request.user)

        payment_status = request.query_params.get(
            'payment_status'
        )

        if payment_status is not None:

            if payment_status not in ['pending', 'paid']:
                return Response({
                    'success': False,
                    'message': 'Invalid payment status.'
                }, status=status.HTTP_400_BAD_REQUEST)

            queryset = queryset.filter(
                payment_status=payment_status
            )

        serializer = BillResponseSerializer(
            queryset,
            many=True
        )

        return Response({
            'success': True,
            'message': 'Bills fetched successfully.',
            'data': serializer.data
        }, status=status.HTTP_200_OK)


class BillDetailAPIView(APIView):

    def get_permissions(self):

        if self.request.method == 'PATCH':
            return [IsAdminOrReceptionist()]

        return [CanViewBill()]

    def get(self, request, id):

        bill = get_object_or_404(
            get_bill_queryset(request.user),
            id=id
        )

        return Response({
            'success': True,
            'message': 'Bill fetched successfully.',
            'data': BillResponseSerializer(bill).data
        }, status=status.HTTP_200_OK)

    @transaction.atomic
    def patch(self, request, id):

        bill = get_object_or_404(
            Bill.objects.select_for_update(),
            id=id
        )

        if bill.payment_status == 'paid':
            return Response({
                'success': False,
                'message': 'Paid bills cannot be modified.'
            }, status=status.HTTP_400_BAD_REQUEST)

        serializer = BillUpdateSerializer(
            bill,
            data=request.data,
            partial=True
        )

        if not serializer.is_valid():
            return Response({
                'success': False,
                'errors': serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        bill = serializer.save()

        return Response({
            'success': True,
            'message': 'Bill updated successfully.',
            'data': BillResponseSerializer(bill).data
        }, status=status.HTTP_200_OK)


class BillPaymentAPIView(APIView):

    permission_classes = [IsAdminOrReceptionist]

    @transaction.atomic
    def patch(self, request, id):

        bill = get_object_or_404(
            Bill.objects.select_for_update(),
            id=id
        )

        if bill.payment_status == 'paid':
            return Response({
                'success': False,
                'message': 'Bill is already paid.'
            }, status=status.HTTP_400_BAD_REQUEST)

        bill.payment_status = 'paid'
        bill.paid_at = timezone.now()

        bill.save(
            update_fields=[
                'payment_status',
                'paid_at',
                'updated_at'
            ]
        )

        return Response({
            'success': True,
            'message': 'Payment recorded successfully.',
            'data': BillResponseSerializer(bill).data
        }, status=status.HTTP_200_OK)

class BillReceiptAPIView(APIView):

    permission_classes = [CanViewBill]

    def get(self, request, id):

        bill = get_object_or_404(
            get_bill_queryset(request.user),
            id=id
        )

        if bill.payment_status != 'paid':

            return Response({
                'success': False,
                'message': 'Receipt is available only for paid bills.'
            }, status=status.HTTP_400_BAD_REQUEST)

        serializer = BillReceiptSerializer(bill)

        return Response({
            'success': True,
            'message': 'Payment receipt fetched successfully.',
            'data': serializer.data
        }, status=status.HTTP_200_OK)