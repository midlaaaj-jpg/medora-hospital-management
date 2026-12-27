from django.urls import path
from .views import *

urlpatterns = [
    path(
        'register/',
        DoctorRegistrationAPIView.as_view(),
        name='doctor-register'
    ),

    path(
        '',
        DoctorListAPIView.as_view(),
        name='doctor-list'
    ),

    path(
        '<int:id>/',
        DoctorDetailAPIView.as_view(),
        name='doctor-detail'
    ),

    path(
        'availability/',
        DoctorAvailabilityListCreateAPIView.as_view(),
        name='availability-list-create'
    ),

    path(
        'availability/<int:id>/',
        DoctorAvailabilityDetailAPIView.as_view(),
        name='availability-detail'
    ),
]