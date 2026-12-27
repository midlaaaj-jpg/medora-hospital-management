from django.db import models

from appointments.models import Appointment


class Consultation(models.Model):

    appointment = models.OneToOneField(
        Appointment,
        on_delete=models.PROTECT,
        related_name='consultation'
    )

    symptoms = models.TextField()

    diagnosis = models.TextField()

    treatment_plan = models.TextField(blank=True)

    notes = models.TextField(blank=True)

    follow_up_date = models.DateField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return (
            f"Consultation - "
            f"{self.appointment.patient} - "
            f"{self.appointment.appointment_date}"
        )