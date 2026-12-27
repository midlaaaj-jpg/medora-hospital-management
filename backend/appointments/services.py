from datetime import datetime, timedelta

from django.utils import timezone

from doctors.models import DoctorAvailability
from .models import Appointment


def get_available_slots(doctor, appointment_date,
                        exclude_appointment_id=None):

    if appointment_date < timezone.localdate():
        return []

    if not (
        doctor.is_available
        and doctor.user.is_active
        and doctor.department.is_active
    ):
        return []

    availability = DoctorAvailability.objects.filter(
        doctor=doctor,
        day_of_week=appointment_date.weekday(),
        is_active=True
    ).first()

    if not availability:
        return []

    start = datetime.combine(
        appointment_date,
        availability.start_time
    )

    end = datetime.combine(
        appointment_date,
        availability.end_time
    )

    duration = timedelta(
        minutes=availability.slot_duration
    )

    if duration <= timedelta(0):
        return []

    appointments = Appointment.objects.filter(
        doctor=doctor,
        appointment_date=appointment_date
    ).exclude(status='cancelled')

    if exclude_appointment_id is not None:
        appointments = appointments.exclude(
            id=exclude_appointment_id
        )

    booked_intervals = []

    for appointment in appointments:
        booked_start = datetime.combine(
            appointment_date,
            appointment.appointment_time
        )

        booked_end = booked_start + timedelta(
            minutes=appointment.slot_duration
        )

        booked_intervals.append(
            (booked_start, booked_end)
        )

    now = timezone.localtime().replace(tzinfo=None)

    slots = []

    while start + duration <= end:

        slot_end = start + duration

        is_booked = any(
            start < booked_end
            and slot_end > booked_start
            for booked_start, booked_end
            in booked_intervals
        )

        if start > now and not is_booked:
            slots.append({
                'start_time': start.time().isoformat(),
                'end_time': slot_end.time().isoformat(),
                'slot_duration': availability.slot_duration
            })

        start += duration

    return slots