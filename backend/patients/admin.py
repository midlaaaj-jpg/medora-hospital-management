from django.contrib import admin
from .models import PatientProfile


@admin.register(PatientProfile)
class PatientProfileAdmin(admin.ModelAdmin):

    list_display = (
        'patient_id',
        'full_name',
        'user',
        'age',
        'gender',
        'contact',
        'blood_group',
        'account_status',
        'created_at'
    )

    search_fields = (
        'patient_id',
        'user__username',
        'user__first_name',
        'user__last_name',
        'contact'
    )

    list_filter = (
        'gender',
        'blood_group',
        'user__is_active'
    )

    readonly_fields = (
        'patient_id',
        'age',
        'created_at',
        'updated_at'
    )

    list_select_related = ('user',)

    ordering = ('-created_at',)

    @admin.display(description='Full Name')
    def full_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    @admin.display(description='Active', boolean=True)
    def account_status(self, obj):
        return obj.user.is_active