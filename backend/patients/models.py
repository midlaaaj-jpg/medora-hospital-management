
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError
from datetime import date


class PatientProfile(models.Model):

    GENDER_CHOICES = [
        ('male', 'Male'),
        ('female', 'Female'),
        ('other', 'Other'),
    ]

    BLOOD_GROUP_CHOICES = [
        ('A+', 'A+'),
        ('A-', 'A-'),
        ('B+', 'B+'),
        ('B-', 'B-'),
        ('AB+', 'AB+'),
        ('AB-', 'AB-'),
        ('O+', 'O+'),
        ('O-', 'O-'),
        ('unknown', 'Unknown'),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='patient_profile'
    )

    patient_id = models.CharField(
        max_length=20,
        unique=True,
        editable=False
    )

    date_of_birth = models.DateField()

    gender = models.CharField(
        max_length=10,
        choices=GENDER_CHOICES
    )

    contact = models.CharField(max_length=15)

    blood_group = models.CharField(
        max_length=10,
        choices=BLOOD_GROUP_CHOICES,
        default='unknown'
    )

    address = models.TextField()

    medical_history = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        super().clean()

        if self.date_of_birth and self.date_of_birth > date.today():
            raise ValidationError({
                'date_of_birth': 'Date of birth cannot be in the future.'
            })

        if self.user_id and self.user.role != 'patient':
            raise ValidationError({
                'user': 'User must have the patient role.'
            })

    @property
    def age(self):
        today = date.today()

        return today.year - self.date_of_birth.year - (
            (today.month, today.day) <
            (self.date_of_birth.month, self.date_of_birth.day)
        )

    def save(self, *args, **kwargs):
        if not self.patient_id:
            self.patient_id = f"PAT-{self.user_id:06d}"

        super().save(*args, **kwargs)

    def __str__(self):
        return self.user.get_full_name() or self.user.username
