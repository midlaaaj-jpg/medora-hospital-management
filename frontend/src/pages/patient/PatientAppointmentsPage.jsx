
import { useEffect, useState, useCallback } from 'react';
import {
    useNavigate,
    useSearchParams,
} from 'react-router-dom';

import {
    CalendarDays,
    CalendarPlus,
    CalendarCheck,
    Clock,
    CheckCircle2,
    XCircle,
    Search,
    Stethoscope,
} from 'lucide-react';

import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';

import {
    listAppointments,
    getAppointment,
    updateAppointmentStatus,
} from '../../api/appointmentsApi';

import {
    formatDateIN,
    formatTimeIN,
} from '../../utils/format';

import { parseApiError } from '../../utils/errors';

const panel =
    'rounded-2xl border border-[#E5E7EB] bg-white p-5 dark:border-[#30434D] dark:bg-[#1B2933]';

const input =
    'w-full rounded-xl border border-[#E5E7EB] bg-[#F4F4F5] p-3 text-sm outline-none focus:border-[#4295A1] dark:border-[#30434D] dark:bg-[#263640]';

const statusOptions = [
    'pending',
    'confirmed',
    'completed',
    'cancelled',
];

function errorText(error) {
    const parsed = parseApiError(error);

    return [
        parsed.message,
        ...Object.entries(parsed.fieldErrors || {}).map(
            ([key, value]) => `${key}: ${value}`
        ),
    ].filter(Boolean).join(' ');
}

function canCancel(appointment) {
    return ['pending', 'confirmed'].includes(
        appointment?.status
    );
}

export default function PatientAppointmentsPage() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();

    const [appointments, setAppointments] = useState([]);
    const [selected, setSelected] = useState(null);

    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);

    const [error, setError] = useState('');
    const [modalError, setModalError] = useState('');
    const [notice, setNotice] = useState('');

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);
    const [mode, setMode] = useState('');

    // Fetch appointments belonging to the logged-in patient.

    const refresh = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await listAppointments();

            setAppointments(response.data);
        } catch (err) {
            setError(errorText(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => refresh(), 0);
        return () => clearTimeout(timer);
      }, [refresh]);

    // Fetch appointment details from the backend.

    const openAppointment = useCallback(async (id) => {
        setBusy(true);
        setError('');
        setModalError('');

        try {
            const response = await getAppointment(id);

            setSelected(response.data);
            setMode('view');
        } catch (err) {
            setError(errorText(err));
        } finally {
            setBusy(false);
        }
    }, []);

    // Open appointment when redirected from booking page.

    useEffect(() => {
      const timer = setTimeout(() => {
          if (loading || busy || error) return;

          const id = params.get('appointment');

          if (!id) return;

          setParams({}, { replace: true });

          if (
              appointments.some(
                  (item) => String(item.id) === id
              )
          ) {
              openAppointment(id);
          } else {
              setError('Appointment not found.');
          }
      }, 0);
      return () => clearTimeout(timer);
    }, [
        loading,
        busy,
        error,
        params,
        appointments,
        setParams,
        openAppointment,
    ]);

    function closeModal() {
        if (busy) return;

        setMode('');
        setSelected(null);
        setModalError('');
    }

    // Cancel appointment using the real status endpoint.

    async function cancelAppointment() {
        if (busy || !canCancel(selected)) return;

        setBusy(true);
        setModalError('');
        setNotice('');

        try {
            const response = await updateAppointmentStatus(
                selected.id,
                'cancelled'
            );

            setSelected(response.data);
            setMode('view');

            setNotice(
                response.message ||
                'Appointment cancelled successfully.'
            );

            await refresh();
        } catch (err) {
            setModalError(errorText(err));
        } finally {
            setBusy(false);
        }
    }

    // Search and status filtering.

    const filtered = appointments.filter((item) => {
        const matchesStatus =
            !status || item.status === status;

        const matchesSearch = [
            item.doctor_name,
            item.department_name,
            item.reason,
            String(item.id),
        ].some((value) =>
            String(value || '')
                .toLowerCase()
                .includes(search.trim().toLowerCase())
        );

        return matchesStatus && matchesSearch;
    });

    const pageSize = 10;

    const totalPages = Math.max(
        1,
        Math.ceil(filtered.length / pageSize)
    );

    const currentPage = Math.min(page, totalPages);

    const visibleAppointments = filtered.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    const stats = [
        {
            label: 'Pending',
            value: 'pending',
            icon: Clock,
            color: 'text-amber-500',
            background: 'bg-amber-50 dark:bg-amber-950',
        },
        {
            label: 'Confirmed',
            value: 'confirmed',
            icon: CalendarCheck,
            color: 'text-[#4295A1]',
            background: 'bg-[#DBEFED] dark:bg-[#263F46]',
        },
        {
            label: 'Completed',
            value: 'completed',
            icon: CheckCircle2,
            color: 'text-emerald-500',
            background: 'bg-emerald-50 dark:bg-emerald-950',
        },
        {
            label: 'Cancelled',
            value: 'cancelled',
            icon: XCircle,
            color: 'text-red-500',
            background: 'bg-red-50 dark:bg-red-950',
        },
    ];

    return (
        <div className="space-y-6">

            {/* Page heading */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div>
                    <h1 className="text-2xl font-bold">
                        My Appointments
                    </h1>

                    <p className="mt-1 text-sm opacity-70">
                        Track and manage your hospital appointments.
                    </p>
                </div>

                <Button
                    onClick={() =>
                        navigate('/patient/book-appointment')
                    }
                >
                    <CalendarPlus size={18} />
                    Book New Appointment
                </Button>
            </div>

            {/* Notifications */}

            {notice && (
                <div
                    role="status"
                    className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                >
                    {notice}
                </div>
            )}

            {error && (
                <div
                    role="alert"
                    className="space-y-3 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-200"
                >
                    <p>{error}</p>

                    <Button
                        variant="outline"
                        onClick={refresh}
                    >
                        Try Again
                    </Button>
                </div>
            )}

            {/* Appointment statistics */}

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

                {stats.map((item) => {
                    const Icon = item.icon;

                    const count = appointments.filter(
                        (appointment) =>
                            appointment.status === item.value
                    ).length;

                    return (
                        <button
                            key={item.value}
                            type="button"
                            aria-pressed={status === item.value}
                            disabled={loading || busy}
                            className={`${panel} text-left transition-colors ${status === item.value
                                ? 'ring-2 ring-[#4295A1]'
                                : ''
                                }`}
                            onClick={() => {
                                setStatus(
                                    status === item.value
                                        ? ''
                                        : item.value
                                );

                                setPage(1);
                            }}
                        >
                            <div
                                className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${item.background}`}
                            >
                                <Icon
                                    size={22}
                                    className={item.color}
                                />
                            </div>

                            <p className="text-sm opacity-70">
                                {item.label}
                            </p>

                            <p className="mt-1 text-2xl font-bold">
                                {loading || error ? '—' : count}
                            </p>
                        </button>
                    );
                })}
            </div>

            {/* Search and filter */}

            <section className={panel}>

                <div className="mb-5 grid gap-3 sm:grid-cols-2">

                    <div className="relative">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50"
                        />

                        <input
                            aria-label="Search appointments"
                            className={`${input} pl-10`}
                            placeholder="Search doctor or department"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                        />
                    </div>

                    <select
                        aria-label="Appointment status"
                        className={input}
                        value={status}
                        onChange={(event) => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">
                            All Appointment Statuses
                        </option>

                        {statusOptions.map((item) => (
                            <option key={item} value={item}>
                                {item.charAt(0).toUpperCase() +
                                    item.slice(1)}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Loading */}

                {loading && (
                    <p
                        role="status"
                        className="py-10 text-center opacity-70"
                    >
                        Loading your appointments...
                    </p>
                )}

                {/* Empty state */}

                {!loading &&
                    !error &&
                    !visibleAppointments.length && (
                        <div className="py-12 text-center">

                            <CalendarDays
                                size={44}
                                className="mx-auto mb-4 text-[#4295A1]"
                            />

                            <h2 className="font-semibold">
                                No appointments found
                            </h2>

                            <p className="mt-2 text-sm opacity-70">
                                {appointments.length
                                    ? 'Try changing your search or filters.'
                                    : 'Book an appointment to get started.'}
                            </p>

                            <div className="mt-4">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        if (appointments.length) {
                                            setSearch('');
                                            setStatus('');
                                            setPage(1);
                                        } else {
                                            navigate(
                                                '/patient/book-appointment'
                                            );
                                        }
                                    }}
                                >
                                    {appointments.length
                                        ? 'Clear Filters'
                                        : 'Book Appointment'}
                                </Button>
                            </div>
                        </div>
                    )}

                {/* Appointment cards */}

                {!loading && !error && (
                    <div className="grid gap-4 xl:grid-cols-2">

                        {visibleAppointments.map((item) => (
                            <article
                                key={item.id}
                                className="rounded-xl border border-[#E5E7EB] p-4 dark:border-[#30434D]"
                            >

                                <div className="flex items-start justify-between gap-3">

                                    <div className="flex min-w-0 items-center gap-3">

                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#DBEFED] text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
                                            <Stethoscope size={24} />
                                        </div>

                                        <div className="min-w-0">
                                            <h2 className="break-words font-semibold">
                                                Dr. {item.doctor_name}
                                            </h2>

                                            <p className="text-sm opacity-70">
                                                {item.department_name}
                                            </p>
                                        </div>
                                    </div>

                                    <StatusBadge status={item.status} />
                                </div>

                                <div className="my-4 space-y-3 text-sm">

                                    <div className="flex items-center gap-2">
                                        <CalendarDays
                                            size={17}
                                            className="text-[#4295A1]"
                                        />

                                        {formatDateIN(item.appointment_date)}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Clock
                                            size={17}
                                            className="text-[#4295A1]"
                                        />

                                        {formatTimeIN(item.appointment_time)}
                                        {' · '}
                                        {item.slot_duration} minutes
                                    </div>

                                    <p className="text-xs opacity-60">
                                        Appointment #{item.id}
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-4 dark:border-[#30434D]">

                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={busy}
                                        onClick={() =>
                                            openAppointment(item.id)
                                        }
                                    >
                                        View Details
                                    </Button>

                                    {canCancel(item) && (
                                        <button
                                            type="button"
                                            disabled={busy}
                                            className="rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
                                            onClick={() => {
                                                setSelected(item);
                                                setModalError('');
                                                setMode('cancel');
                                            }}
                                        >
                                            Cancel Appointment
                                        </button>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {/* Pagination */}

                {!loading && !error && filtered.length > 0 && (
                    <div className="mt-5 flex items-center justify-between gap-3">

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={currentPage === 1}
                            onClick={() =>
                                setPage(currentPage - 1)
                            }
                        >
                            Previous
                        </Button>

                        <span className="text-sm opacity-70">
                            Page {currentPage} of {totalPages}
                        </span>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={currentPage === totalPages}
                            onClick={() =>
                                setPage(currentPage + 1)
                            }
                        >
                            Next
                        </Button>
                    </div>
                )}
            </section>

            {/* Appointment details and cancellation modal */}

            <Modal
                open={!!mode}
                title={
                    mode === 'cancel'
                        ? 'Cancel Appointment'
                        : 'Appointment Details'
                }
                size="lg"
                onClose={closeModal}
                disableClose={busy}
            >

                {modalError && (
                    <p
                        role="alert"
                        className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200"
                    >
                        {modalError}
                    </p>
                )}

                {mode === 'view' && selected && (
                    <div className="space-y-5">

                        <div className="flex items-center justify-between">
                            <p className="font-semibold">
                                Appointment #{selected.id}
                            </p>

                            <StatusBadge status={selected.status} />
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm">

                            {[
                                ['Doctor', selected.doctor_name],
                                ['Department', selected.department_name],
                                [
                                    'Date',
                                    formatDateIN(
                                        selected.appointment_date
                                    ),
                                ],
                                [
                                    'Time',
                                    formatTimeIN(
                                        selected.appointment_time
                                    ),
                                ],
                                [
                                    'Duration',
                                    `${selected.slot_duration} minutes`,
                                ],
                                ['Patient', selected.patient_name],
                                ['Patient ID', selected.patient_code],
                                ['Booked By', selected.booked_by_name],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <p className="opacity-60">{label}</p>

                                    <p className="mt-1 break-words font-semibold">
                                        {value || '—'}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className="rounded-xl bg-[#F4F4F5] p-4 dark:bg-[#263640]">
                            <p className="mb-2 text-sm font-semibold">
                                Reason for Visit
                            </p>

                            <p className="whitespace-pre-wrap break-words text-sm">
                                {selected.reason || 'No reason provided.'}
                            </p>
                        </div>

                        {selected.status === 'pending' && (
                            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                                Your appointment is awaiting hospital
                                confirmation.
                            </p>
                        )}

                        {selected.status === 'completed' && (
                            <div className="space-y-3">

                                <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                                    This appointment has been completed.
                                </p>

                                <Button
                                    onClick={() =>
                                        navigate(
                                            `/patient/medical-records?appointment=${selected.id}`
                                        )
                                    }
                                >
                                    View Medical Record
                                </Button>

                            </div>
                        )}

                        <div className="flex flex-wrap gap-3">

                            <Button
                                variant="outline"
                                disabled={busy}
                                onClick={closeModal}
                            >
                                Close
                            </Button>

                            {canCancel(selected) && (
                                <button
                                    type="button"
                                    disabled={busy}
                                    className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                                    onClick={() => {
                                        setModalError('');
                                        setMode('cancel');
                                    }}
                                >
                                    Cancel Appointment
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Cancellation confirmation */}

                {mode === 'cancel' && selected && (
                    <div className="space-y-5">

                        <div className="rounded-xl bg-red-50 p-4 text-red-800 dark:bg-red-950 dark:text-red-200">

                            <h3 className="font-semibold">
                                Are you sure you want to cancel?
                            </h3>

                            <p className="mt-2 text-sm">
                                This action cannot be undone.
                                You can book another appointment if needed.
                            </p>
                        </div>

                        <div className="space-y-2 text-sm">

                            <p>
                                <strong>Doctor:</strong>{' '}
                                {selected.doctor_name}
                            </p>

                            <p>
                                <strong>Date:</strong>{' '}
                                {formatDateIN(
                                    selected.appointment_date
                                )}
                            </p>

                            <p>
                                <strong>Time:</strong>{' '}
                                {formatTimeIN(
                                    selected.appointment_time
                                )}
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-3">

                            <Button
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                    setModalError('');
                                    setMode('view');
                                }}
                            >
                                Keep Appointment
                            </Button>

                            <button
                                type="button"
                                disabled={busy || !canCancel(selected)}
                                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                                onClick={cancelAppointment}
                            >
                                {busy
                                    ? 'Cancelling...'
                                    : 'Confirm Cancellation'}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
