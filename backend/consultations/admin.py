from django.contrib import admin
from .models import Consultation


@admin.register(Consultation)
class ConsultationAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'appointment',
        'follow_up_date',
        'created_at',
    )

    search_fields = (
        'appointment__patient__patient_id',
        'appointment__patient__user__first_name',
        'appointment__doctor__user__first_name',
    )

    list_select_related = (
        'appointment__patient__user',
        'appointment__doctor__user',
    )

    readonly_fields = (
        'created_at',
        'updated_at',
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False