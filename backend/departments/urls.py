from django.urls import path
from .views import *

urlpatterns = [
    path('', DepartmentListCreateAPIView.as_view(), name='department-list-create'),
    path('<int:id>/', DepartmentDetailAPIView.as_view(), name='department-detail'),
]