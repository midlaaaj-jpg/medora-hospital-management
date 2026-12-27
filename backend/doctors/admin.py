from django.contrib import admin
from .models import DoctorProfile,DoctorAvailability
# Register your models here.    
@admin.register(DoctorProfile)
class DoctorProfileAdmin(admin.ModelAdmin):
    ist_display = (
        'id',
        'user',
        'department',
        'specialization',
        'experience',
        'consultation_fee',
        'is_available'
    )

    search_fields = (
        'user__username',
        'user__first_name',
        'user__last_name',
        'specialization'
    )

    list_filter = (
        'department',
        'is_available'
    )

    readonly_fields = (
        'created_at',
        'updated_at'
    )

    list_select_related = (
        'user',
        'department'
    )
@admin.register(DoctorAvailability)
class DoctorAvailabilityAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'doctor',
        'day_of_week',
        'start_time',
        'end_time',
        'slot_duration',
        'is_active'
    )

    list_filter = (
        'day_of_week',
        'is_active'
    )

    search_fields = (
        'doctor__user__first_name',
        'doctor__user__last_name',
        'doctor__user__username'
    )

    list_select_related = (
        'doctor__user',
    )

    ordering = (
        'doctor',
        'day_of_week'
    )