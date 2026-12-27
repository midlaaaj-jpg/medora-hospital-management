from django.db import models
from django.conf import settings
from departments.models import Department
from django.db.models import Q, F
from django.core.validators import MinValueValidator
# Create your models here.

class DoctorProfile(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='doctor_profile'
    )

    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        related_name='doctors'
    )

    specialization = models.CharField(max_length=100)
    qualification = models.CharField(max_length=200)
    experience = models.PositiveIntegerField(default=0)
    contact = models.CharField(max_length=15)

    consultation_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.user.get_full_name() or self.user.username

class DoctorAvailability(models.Model):

    DAY_CHOICES = [
        (0, 'Monday'),
        (1, 'Tuesday'),
        (2, 'Wednesday'),
        (3, 'Thursday'),
        (4, 'Friday'),
        (5, 'Saturday'),
        (6, 'Sunday'),
    ]

    doctor = models.ForeignKey(
        DoctorProfile,
        on_delete=models.CASCADE,
        related_name='availabilities'
    )

    day_of_week = models.IntegerField(
        choices=DAY_CHOICES
    )

    start_time = models.TimeField()

    end_time = models.TimeField()

    slot_duration = models.PositiveIntegerField(
        default=30,
        validators=[MinValueValidator(1)]
    )

    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['doctor', 'day_of_week']

        constraints = [
            models.UniqueConstraint(
                fields=['doctor', 'day_of_week'],
                name='unique_doctor_working_day'
            ),
            models.CheckConstraint(
                condition=Q(end_time__gt=F('start_time')),
                name='valid_doctor_working_hours'
            ),
            models.CheckConstraint(
                condition=Q(slot_duration__gt=0),
                name='positive_doctor_slot_duration'
            ),
            models.CheckConstraint(
                condition=Q(day_of_week__range=(0, 6)),
                name='valid_doctor_working_day'
            )
        ]

    def __str__(self):
        return f"{self.doctor} - {self.get_day_of_week_display()}"