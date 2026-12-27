
from django.contrib import admin
from django.urls import path,include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/accounts/', include('accounts.urls')),
    path('api/departments/', include('departments.urls')),
    path('api/doctors/',include('doctors.urls')),
    path('api/patients/',include('patients.urls')),
    path('api/appointments/', include('appointments.urls')),
    path('api/consultations/',include('consultations.urls')),
    path('api/prescriptions/',include('prescriptions.urls')),
    path('api/billing/', include('billing.urls')),
    path('api/dashboard/', include('dashboard.urls')),
]
