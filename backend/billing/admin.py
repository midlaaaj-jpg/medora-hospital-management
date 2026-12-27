from django.contrib import admin
from .models import Bill


@admin.register(Bill)
class BillAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'appointment',
        'consultation_fee',
        'medicine_fee',
        'lab_fee',
        'total_amount',
        'payment_status',
        'created_at'
    )

    list_filter = (
        'payment_status',
        'created_at'
    )

    list_select_related = (
        'appointment__patient__user',
        'appointment__doctor__user',
        'created_by'
    )

    readonly_fields = (
        'appointment',
        'consultation_fee',
        'medicine_fee',
        'lab_fee',
        'total_amount',
        'payment_status',
        'created_by',
        'paid_at',
        'created_at',
        'updated_at'
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False