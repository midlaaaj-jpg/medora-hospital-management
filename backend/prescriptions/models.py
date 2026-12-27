from django.db import models
from django.core.validators import MinValueValidator
from consultations.models import Consultation


class Prescription(models.Model):

    consultation = models.OneToOneField(
        Consultation,
        on_delete=models.PROTECT,
        related_name='prescription'
    )

    instructions = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Prescription - {self.consultation}"


class PrescriptionItem(models.Model):

    prescription = models.ForeignKey(
        Prescription,
        on_delete=models.CASCADE,
        related_name='items'
    )

    medicine_name = models.CharField(max_length=200)

    dosage = models.CharField(max_length=100)

    frequency = models.CharField(max_length=100)

    duration_days = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    instructions = models.TextField(blank=True)

    class Meta:
        ordering = ['id']

        constraints = [
            models.CheckConstraint(
                condition=models.Q(duration_days__gt=0),
                name='positive_prescription_duration'
            )
        ]

    def __str__(self):
        return self.medicine_name