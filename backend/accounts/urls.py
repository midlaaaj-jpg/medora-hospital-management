from django.urls import path
from .views import *

urlpatterns = [

    # Authentication

    path(
        'register/',
        RegisterAPIView.as_view(),
        name='register'
    ),

    path(
        'login/',
        LoginAPIView.as_view(),
        name='login'
    ),

    path(
        'me/',
        MeAPIView.as_view(),
        name='me'
    ),

    path(
        'logout/',
        LogoutAPIView.as_view(),
        name='logout'
    ),

    # Receptionist Management

    path(
        'receptionists/',
        ReceptionistListCreateAPIView.as_view(),
        name='receptionist-list-create'
    ),

    path(
        'receptionists/<int:pk>/',
        ReceptionistDetailAPIView.as_view(),
        name='receptionist-detail'
    ),

    path(
        'receptionists/<int:pk>/status/',
        ReceptionistStatusAPIView.as_view(),
        name='receptionist-status'
    ),
]