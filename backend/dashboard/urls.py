from django.urls import path

from .views import (
    AdminDashboardAPIView,
    DoctorDashboardAPIView,
    ReceptionistDashboardAPIView,
    PatientDashboardAPIView
)


urlpatterns = [

    path(
        'admin/',
        AdminDashboardAPIView.as_view(),
        name='admin-dashboard'
    ),

    path(
        'doctor/',
        DoctorDashboardAPIView.as_view(),
        name='doctor-dashboard'
    ),

    path(
        'receptionist/',
        ReceptionistDashboardAPIView.as_view(),
        name='receptionist-dashboard'
    ),

    path(
        'patient/',
        PatientDashboardAPIView.as_view(),
        name='patient-dashboard'
    ),
]