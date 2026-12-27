from django.urls import path

from .views import (
    BillCreateAPIView,
    BillListAPIView,
    BillDetailAPIView,
    BillPaymentAPIView,
    BillReceiptAPIView
)


urlpatterns = [

    path(
        'create/',
        BillCreateAPIView.as_view(),
        name='bill-create'
    ),

    path(
        '',
        BillListAPIView.as_view(),
        name='bill-list'
    ),

    path(
        '<int:id>/',
        BillDetailAPIView.as_view(),
        name='bill-detail'
    ),

    path(
        '<int:id>/pay/',
        BillPaymentAPIView.as_view(),
        name='bill-payment'
    ),
    path(
        '<int:id>/receipt/',
        BillReceiptAPIView.as_view(),
        name='bill-receipt'
    ),
]