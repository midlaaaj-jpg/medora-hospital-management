from django.urls import path
from .views import *


urlpatterns = [
    path(
        'register/',
        PatientRegistrationAPIView.as_view(),
        name='patient-register'
    ),

    path(
        '',
        PatientListAPIView.as_view(),
        name='patient-list'
    ),

    path(
        'me/',
        PatientOwnProfileAPIView.as_view(),
        name='patient-me'
    ),

    path(
        'change-password/',
        PatientChangePasswordAPIView.as_view(),
        name='patient-change-password'
    ),

    path(
        '<int:id>/',
        PatientDetailAPIView.as_view(),
        name='patient-detail'
    ),
    path(
    'doctor/<int:id>/',
    DoctorPatientDetailAPIView.as_view(),
    name='doctor-patient-detail'
),
]