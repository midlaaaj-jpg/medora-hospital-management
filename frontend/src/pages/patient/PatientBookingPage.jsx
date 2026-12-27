
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    CalendarDays,
    Clock,
    Stethoscope,
    CheckCircle2,
    RefreshCw,
} from 'lucide-react';

import Button from '../../components/common/Button';
import { listDoctors } from '../../api/doctorsApi';
import { listDepartments } from '../../api/departmentsApi';

import {
    getAvailableSlots,
    bookAppointment,
} from '../../api/appointmentsApi';

import {
    formatCurrencyINR,
    formatDateIN,
    formatTimeIN,
} from '../../utils/format';

import { parseApiError } from '../../utils/errors';

const panel =
    'rounded-2xl border border-[#E5E7EB] bg-white p-5 dark:border-[#30434D] dark:bg-[#1B2933]';

const input =
    'w-full rounded-xl border border-[#E5E7EB] bg-[#F4F4F5] p-3 outline-none focus:border-[#4295A1] dark:border-[#30434D] dark:bg-[#263640]';

function hospitalToday() {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(({ type, value }) => [type, value])
    );

    return `${values.year}-${values.month}-${values.day}`;
}

function errorMessage(error, fallback) {
    const parsed = parseApiError(error, fallback);

    return [
        parsed.message,
        ...Object.entries(parsed.fieldErrors || {}).map(
            ([key, value]) => `${key}: ${value}`
        ),
    ].filter(Boolean).join(' ');
}

export default function PatientBookingPage() {
    const navigate = useNavigate();
    const [params] = useSearchParams();

    const preselectedDoctor = params.get('doctor') || '';

    const [doctors, setDoctors] = useState([]);
    const [departments, setDepartments] = useState([]);

    const [department, setDepartment] = useState('');
    const [doctorId, setDoctorId] = useState('');
    const [date, setDate] = useState(hospitalToday);
    const [reason, setReason] = useState('');

    const [slots, setSlots] = useState([]);
    const [selectedTime, setSelectedTime] = useState('');

    const [loading, setLoading] = useState(true);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [booking, setBooking] = useState(false);

    const [error, setError] = useState('');
    const [slotError, setSlotError] = useState('');
    const [bookingError, setBookingError] = useState('');

    const [retry, setRetry] = useState(0);
    const [slotRefresh, setSlotRefresh] = useState(0);

    const [booked, setBooked] = useState(null);

    const today = hospitalToday();

    // Load available doctors and active departments.

    useEffect(() => {
        let active = true;

        async function loadData() {
            setLoading(true);
            setError('');

            try {
                const [doctorResponse, departmentResponse] =
                    await Promise.all([
                        listDoctors({ is_available: true }),
                        listDepartments(),
                    ]);

                if (!active) return;

                const activeDepartments =
                    departmentResponse.data.filter(
                        (item) => item.is_active === true
                    );

                const availableDoctors =
                    doctorResponse.data.filter(
                        (doctor) =>
                            doctor.is_available === true &&
                            activeDepartments.some(
                                (item) =>
                                    String(item.id) ===
                                    String(doctor.department)
                            )
                    );

                setDoctors(availableDoctors);
                setDepartments(activeDepartments);

                const match = availableDoctors.find(
                    (doctor) =>
                        String(doctor.id) === preselectedDoctor
                );

                if (match) {
                    setDoctorId(String(match.id));
                    setDepartment(String(match.department));
                } else {
                    setDoctorId('');
                    setDepartment('');
                }
            } catch (err) {
                if (active) {
                    setError(
                        errorMessage(err, 'Unable to load doctors.')
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        }

        loadData();

        return () => {
            active = false;
        };
    }, [preselectedDoctor, retry]);

    // Fetch real slots whenever doctor or date changes.

    useEffect(() => {
        let active = true;
      const timer = setTimeout(() => {

          setSlots([]);
          setSelectedTime('');
          setSlotError('');

          if (!doctorId || !date || date < hospitalToday()) {
              setLoadingSlots(false);
              return;
          }

          setLoadingSlots(true);

          getAvailableSlots(doctorId, date)
              .then((response) => {
                  if (!active) return;

                  setSlots(
                      Array.isArray(response.available_slots)
                          ? response.available_slots
                          : []
                  );
              })
              .catch((err) => {
                  if (active) {
                      setSlotError(
                          errorMessage(
                              err,
                              'Unable to load available slots.'
                          )
                      );
                  }
              })
              .finally(() => {
                  if (active) setLoadingSlots(false);
              });

      }, 0);
      return () => {
        clearTimeout(timer);
            active = false;
        };
    }, [doctorId, date, slotRefresh]);

    const filteredDoctors = doctors.filter(
        (doctor) =>
            !department ||
            String(doctor.department) === department
    );

    const selectedDoctor = doctors.find(
        (doctor) => String(doctor.id) === doctorId
    );

    function resetSlots() {
        setSlots([]);
        setSelectedTime('');
        setSlotError('');
        setBookingError('');
    }

    async function handleBooking(event) {
        event.preventDefault();

        if (booking || booked) return;

        setBookingError('');

        if (!selectedDoctor || !date || !selectedTime) {
            setBookingError(
                'Please select a doctor, date and available time slot.'
            );
            return;
        }

        if (date < hospitalToday()) {
            setBookingError('Past dates cannot be booked.');
            return;
        }

        if (
            !slots.some(
                (slot) => slot.start_time === selectedTime
            )
        ) {
            setBookingError(
                'Please select a currently available slot.'
            );
            return;
        }

        setBooking(true);

        try {
            const response = await bookAppointment({
                doctor: Number(doctorId),
                appointment_date: date,
                appointment_time: selectedTime,
                reason: reason.trim(),
            });

            setBooked(response.data);
        } catch (err) {
            setBookingError(
                errorMessage(err, 'Unable to book appointment.')
            );

            // Reload slots if another user has booked the slot
            // or the backend rejects its availability.

            if (
                [400, 404, 409].includes(err.response?.status)
            ) {
                setSelectedTime('');
                setSlots([]);
                setSlotRefresh((value) => value + 1);
            }
        } finally {
            setBooking(false);
        }
    }

    // Successful booking screen.

    if (booked) {
        return (
            <div className="mx-auto max-w-xl">
                <div className={`${panel} space-y-5 text-center`}>

                    <CheckCircle2
                        size={56}
                        className="mx-auto text-emerald-500"
                    />

                    <h1 className="text-2xl font-bold">
                        Appointment Booked Successfully!
                    </h1>

                    <p className="text-sm opacity-70">
                        Your appointment request has been submitted.
                        Please wait for hospital confirmation.
                    </p>

                    <div className="space-y-3 rounded-xl bg-[#F4F4F5] p-5 text-left dark:bg-[#263640]">

                        {[
                            ['Appointment ID', `#${booked.id}`],
                            ['Doctor', booked.doctor_name],
                            ['Department', booked.department_name],
                            [
                                'Date',
                                formatDateIN(booked.appointment_date),
                            ],
                            [
                                'Time',
                                formatTimeIN(booked.appointment_time),
                            ],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="flex justify-between gap-4 text-sm"
                            >
                                <span className="opacity-70">{label}</span>
                                <strong>{value}</strong>
                            </div>
                        ))}

                        <div className="flex justify-between">
                            <span>Status</span>

                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                                {booked.status}
                            </span>
                        </div>
                    </div>

                    <Button
                        className="w-full"
                        onClick={() =>
                            navigate(
                                `/patient/appointments?appointment=${booked.id}`
                            )
                        }
                    >
                        View My Appointments
                    </Button>

                    <Button
                        variant="outline"
                        className="w-full"
                        onClick={() =>
                            navigate('/patient/dashboard')
                        }
                    >
                        Back to Dashboard
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">

            {/* Page heading */}

            <div>
                <h1 className="text-2xl font-bold">
                    Book Appointment
                </h1>

                <p className="mt-1 text-sm opacity-70">
                    Choose your doctor and a convenient time for
                    your consultation.
                </p>
            </div>

            {loading && (
                <div className={panel} role="status">
                    Loading available doctors...
                </div>
            )}

            {!loading && error && (
                <div className={`${panel} space-y-3`}>
                    <p role="alert" className="text-red-500">
                        {error}
                    </p>

                    <Button
                        variant="outline"
                        onClick={() => setRetry((value) => value + 1)}
                    >
                        Try Again
                    </Button>
                </div>
            )}

            {!loading && !error && (
                <form
                    onSubmit={handleBooking}
                    className="grid items-start gap-6 xl:grid-cols-3"
                >

                    {/* Booking form */}

                    <div className="space-y-5 xl:col-span-2">

                        {/* Step 1: Doctor */}

                        <section className={`${panel} space-y-4`}>

                            <h2 className="flex items-center gap-2 text-lg font-semibold">
                                <Stethoscope
                                    size={21}
                                    className="text-[#4295A1]"
                                />
                                1. Select Doctor
                            </h2>

                            <label className="block space-y-2 text-sm">
                                <span>Department</span>

                                <select
                                    className={input}
                                    value={department}
                                    disabled={booking}
                                    onChange={(event) => {
                                        setDepartment(event.target.value);
                                        setDoctorId('');
                                        resetSlots();
                                    }}
                                >
                                    <option value="">
                                        All Departments
                                    </option>

                                    {departments.map((item) => (
                                        <option
                                            key={item.id}
                                            value={item.id}
                                        >
                                            {item.name}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="block space-y-2 text-sm">
                                <span>Doctor *</span>

                                <select
                                    required
                                    className={input}
                                    value={doctorId}
                                    disabled={booking}
                                    onChange={(event) => {
                                        setDoctorId(event.target.value);
                                        resetSlots();
                                    }}
                                >
                                    <option value="">
                                        Select a doctor
                                    </option>

                                    {filteredDoctors.map((doctor) => (
                                        <option
                                            key={doctor.id}
                                            value={doctor.id}
                                        >
                                            Dr. {doctor.full_name} —{' '}
                                            {formatCurrencyINR(
                                                doctor.consultation_fee
                                            )}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            {!filteredDoctors.length && (
                                <p className="text-sm opacity-70">
                                    No available doctors in this department.
                                </p>
                            )}

                            {selectedDoctor && (
                                <div className="rounded-xl bg-[#DBEFED] p-4 text-[#245B63] dark:bg-[#263F46] dark:text-[#80C5CD]">

                                    <p className="font-semibold">
                                        Dr. {selectedDoctor.full_name}
                                    </p>

                                    <p className="text-sm">
                                        {selectedDoctor.specialization}
                                        {' · '}
                                        {selectedDoctor.qualification}
                                    </p>
                                </div>
                            )}
                        </section>

                        {/* Step 2: Date and time */}

                        <section className={`${panel} space-y-4`}>

                            <h2 className="flex items-center gap-2 text-lg font-semibold">
                                <CalendarDays
                                    size={21}
                                    className="text-[#4295A1]"
                                />
                                2. Select Date & Time
                            </h2>

                            <label className="block space-y-2 text-sm">
                                <span>Appointment Date *</span>

                                <input
                                    required
                                    type="date"
                                    min={today}
                                    value={date}
                                    disabled={booking}
                                    className={input}
                                    onChange={(event) => {
                                        setDate(event.target.value);
                                        resetSlots();
                                    }}
                                />
                            </label>

                            <div className="flex items-center justify-between gap-3">
                                <h3 className="text-sm font-semibold">
                                    Available Time Slots
                                </h3>

                                {doctorId && date && date >= today && (
                                    <button
                                        type="button"
                                        disabled={booking || loadingSlots}
                                        className="flex items-center gap-1 text-sm text-[#317781] disabled:opacity-50 dark:text-[#80C5CD]"
                                        onClick={() => {
                                            resetSlots();
                                            setSlotRefresh((value) => value + 1);
                                        }}
                                    >
                                        <RefreshCw size={15} />
                                        Refresh
                                    </button>
                                )}
                            </div>

                            {!doctorId && (
                                <p className="text-sm opacity-70">
                                    Select a doctor to view available slots.
                                </p>
                            )}

                            {loadingSlots && (
                                <p role="status" className="text-sm opacity-70">
                                    Checking available time slots...
                                </p>
                            )}

                            {slotError && (
                                <p role="alert" className="text-sm text-red-500">
                                    {slotError}
                                </p>
                            )}

                            {doctorId &&
                                date &&
                                date >= today &&
                                !loadingSlots &&
                                !slotError &&
                                !slots.length && (
                                    <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                                        No available slots on this date.
                                        Please choose another date.
                                    </div>
                                )}

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

                                {slots.map((slot) => (
                                    <button
                                        key={slot.start_time}
                                        type="button"
                                        disabled={booking}
                                        aria-pressed={
                                            selectedTime === slot.start_time
                                        }
                                        onClick={() => {
                                            setSelectedTime(slot.start_time);
                                            setBookingError('');
                                        }}
                                        className={`rounded-xl border p-3 text-sm transition-colors ${selectedTime === slot.start_time
                                            ? 'border-[#4295A1] bg-[#4295A1] text-white'
                                            : 'border-[#E5E7EB] hover:border-[#4295A1] dark:border-[#30434D]'
                                            }`}
                                    >
                                        <Clock
                                            size={16}
                                            className="mx-auto mb-1"
                                        />

                                        <p className="font-semibold">
                                            {formatTimeIN(slot.start_time)}
                                        </p>

                                        <p className="mt-1 text-xs opacity-80">
                                            Until {formatTimeIN(slot.end_time)}
                                        </p>

                                        <p className="text-xs opacity-80">
                                            {slot.slot_duration} min
                                        </p>
                                    </button>
                                ))}
                            </div>

                            <p className="text-xs opacity-60">
                                All appointment times are in Indian
                                Standard Time (IST).
                            </p>
                        </section>

                        {/* Step 3: Reason */}

                        <section className={`${panel} space-y-3`}>

                            <h2 className="text-lg font-semibold">
                                3. Reason for Visit
                            </h2>

                            <label className="block space-y-2 text-sm">
                                <span>Reason (optional)</span>

                                <textarea
                                    rows={4}
                                    value={reason}
                                    disabled={booking}
                                    className={input}
                                    placeholder="Briefly describe the reason for your visit..."
                                    onChange={(event) =>
                                        setReason(event.target.value)
                                    }
                                />
                            </label>
                        </section>
                    </div>

                    {/* Booking summary */}

                    <aside className={`${panel} space-y-5 xl:sticky xl:top-6`}>

                        <h2 className="text-lg font-bold">
                            Booking Summary
                        </h2>

                        <div className="space-y-4 text-sm">

                            {[
                                [
                                    'Doctor',
                                    selectedDoctor
                                        ? `Dr. ${selectedDoctor.full_name}`
                                        : 'Not selected',
                                ],
                                [
                                    'Department',
                                    selectedDoctor?.department_name || '—',
                                ],
                                [
                                    'Date',
                                    date ? formatDateIN(date) : '—',
                                ],
                                [
                                    'Time',
                                    selectedTime
                                        ? formatTimeIN(selectedTime)
                                        : 'Not selected',
                                ],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <p className="opacity-60">{label}</p>
                                    <p className="mt-1 font-semibold">
                                        {value}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-[#E5E7EB] pt-4 dark:border-[#30434D]">

                            <p className="text-sm opacity-70">
                                Current Consultation Fee
                            </p>

                            <p className="mt-1 text-2xl font-bold text-[#317781] dark:text-[#80C5CD]">
                                {selectedDoctor
                                    ? formatCurrencyINR(
                                        selectedDoctor.consultation_fee
                                    )
                                    : '—'}
                            </p>
                        </div>

                        <div className="rounded-xl bg-[#F4F4F5] p-3 text-xs leading-relaxed dark:bg-[#263640]">
                            Your appointment will initially be pending.
                            The hospital will confirm your booking.
                            Additional treatment charges may apply.
                            No online payment is collected here.
                        </div>

                        {bookingError && (
                            <p
                                role="alert"
                                className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200"
                            >
                                {bookingError}
                            </p>
                        )}

                        <Button
                            type="submit"
                            className="w-full"
                            loading={booking}
                            disabled={
                                booking ||
                                loadingSlots ||
                                !selectedDoctor ||
                                !date ||
                                date < today ||
                                !selectedTime ||
                                !slots.some(
                                    (slot) =>
                                        slot.start_time === selectedTime
                                )
                            }
                        >
                            {booking
                                ? 'Booking Appointment...'
                                : 'Confirm Booking'}
                        </Button>
                    </aside>
                </form>
            )}
        </div>
    );
}
