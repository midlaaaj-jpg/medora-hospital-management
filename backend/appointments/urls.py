from django.urls import path

from .views import (
    AvailableSlotsAPIView,
    AppointmentBookingAPIView,
    AppointmentListAPIView,
    AppointmentDetailAPIView,
    AppointmentStatusAPIView,
    AppointmentRescheduleAPIView
)


urlpatterns = [

    path(
        '',
        AppointmentListAPIView.as_view(),
        name='appointment-list'
    ),

    path(
        'slots/<int:doctor_id>/',
        AvailableSlotsAPIView.as_view(),
        name='available-slots'
    ),

    path(
        'book/',
        AppointmentBookingAPIView.as_view(),
        name='appointment-book'
    ),

    path(
        '<int:id>/',
        AppointmentDetailAPIView.as_view(),
        name='appointment-detail'
    ),

    path(
        '<int:id>/status/',
        AppointmentStatusAPIView.as_view(),
        name='appointment-status'
    ),

    path(
        '<int:id>/reschedule/',
        AppointmentRescheduleAPIView.as_view(),
        name='appointment-reschedule'
    ),
]