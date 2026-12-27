from django.contrib import admin
from .models import Prescription, PrescriptionItem


class PrescriptionItemInline(admin.TabularInline):

    model = PrescriptionItem

    extra = 0

    can_delete = False

    readonly_fields = (
        'medicine_name',
        'dosage',
        'frequency',
        'duration_days',
        'instructions',
    )

    def has_add_permission(self, request, obj=None):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Prescription)
class PrescriptionAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'consultation',
        'created_at',
    )

    list_select_related = (
        'consultation__appointment__patient__user',
        'consultation__appointment__doctor__user',
    )

    inlines = [PrescriptionItemInline]

    readonly_fields = (
        'consultation',
        'instructions',
        'created_at',
        'updated_at',
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False