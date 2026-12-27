from django.urls import path

from .views import (
    ConsultationCreateAPIView,
    ConsultationListAPIView,
    ConsultationDetailAPIView
)


urlpatterns = [

    path(
        'create/',
        ConsultationCreateAPIView.as_view(),
        name='consultation-create'
    ),

    path(
        '',
        ConsultationListAPIView.as_view(),
        name='consultation-list'
    ),

    path(
        '<int:id>/',
        ConsultationDetailAPIView.as_view(),
        name='consultation-detail'
    ),
]