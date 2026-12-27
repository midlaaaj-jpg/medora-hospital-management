from django.urls import path

from .views import (
    PrescriptionCreateAPIView,
    PrescriptionListAPIView,
    PrescriptionDetailAPIView
)


urlpatterns = [

    path(
        'create/',
        PrescriptionCreateAPIView.as_view(),
        name='prescription-create'
    ),

    path(
        '',
        PrescriptionListAPIView.as_view(),
        name='prescription-list'
    ),

    path(
        '<int:id>/',
        PrescriptionDetailAPIView.as_view(),
        name='prescription-detail'
    ),
]