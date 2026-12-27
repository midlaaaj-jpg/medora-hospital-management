from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator
from decimal import Decimal

from appointments.models import Appointment


class Bill(models.Model):

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
    ]

    appointment = models.OneToOneField(
        Appointment,
        on_delete=models.PROTECT,
        related_name='bill'
    )

    consultation_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))]
    )

    medicine_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        validators=[MinValueValidator(Decimal('0.00'))]
    )

    lab_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        validators=[MinValueValidator(Decimal('0.00'))]
    )

    payment_status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='created_bills'
    )

    paid_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    @property
    def total_amount(self):
        return (
            self.consultation_fee
            + self.medicine_fee
            + self.lab_fee
        )

    class Meta:
        ordering = ['-created_at']

        constraints = [
            models.CheckConstraint(
                condition=models.Q(consultation_fee__gte=0),
                name='non_negative_consultation_fee'
            ),
            models.CheckConstraint(
                condition=models.Q(medicine_fee__gte=0),
                name='non_negative_medicine_fee'
            ),
            models.CheckConstraint(
                condition=models.Q(lab_fee__gte=0),
                name='non_negative_lab_fee'
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(
                        payment_status='pending',
                        paid_at__isnull=True
                    )
                    |
                    models.Q(
                        payment_status='paid',
                        paid_at__isnull=False
                    )
                ),
                name='valid_bill_payment_state'
            )
        ]

    def __str__(self):
        return f"Bill #{self.id} - {self.appointment}"