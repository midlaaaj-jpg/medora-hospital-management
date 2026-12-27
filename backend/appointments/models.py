from django.db import models
from django.conf import settings
from django.db.models import Q
from django.core.validators import MinValueValidator

from doctors.models import DoctorProfile
from patients.models import PatientProfile


class Appointment(models.Model):

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    patient = models.ForeignKey(
        PatientProfile,
        on_delete=models.PROTECT,
        related_name='appointments'
    )

    doctor = models.ForeignKey(
        DoctorProfile,
        on_delete=models.PROTECT,
        related_name='appointments'
    )

    appointment_date = models.DateField()

    appointment_time = models.TimeField()

    slot_duration = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    reason = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )

    booked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='booked_appointments'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = [
            'appointment_date',
            'appointment_time'
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    'doctor',
                    'appointment_date',
                    'appointment_time'
                ],
                condition=~Q(status='cancelled'),
                name='unique_active_doctor_appointment'
            ),

            models.CheckConstraint(
                condition=Q(slot_duration__gt=0),
                name='positive_appointment_duration'
            ),

            models.CheckConstraint(
                condition=Q(
                    status__in=[
                        'pending',
                        'confirmed',
                        'completed',
                        'cancelled'
                    ]
                ),
                name='valid_appointment_status'
            )
        ]

    def __str__(self):
        return (
            f"{self.patient} - {self.doctor} - "
            f"{self.appointment_date} "
            f"{self.appointment_time}"
        )