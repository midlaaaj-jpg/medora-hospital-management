import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Eye,
  ReceiptText,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Textarea from '../../components/common/Textarea';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ErrorAlert from '../../components/common/ErrorAlert';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  bookAppointment,
  getAvailableSlots,
  listAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
} from '../../api/appointmentsApi';
import { listPatients } from '../../api/patientsApi';
import { listDepartments } from '../../api/departmentsApi';
import { listDoctors } from '../../api/doctorsApi';
import { listBills } from '../../api/billingApi';
import { parseApiError } from '../../utils/errors';
import {
  formatCurrencyINR,
  formatDateIN,
  formatTimeIN,
  getTodayIso,
  isAppointmentTimeArrived,
} from '../../utils/format';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PAGE_SIZE = 10;

export default function ReceptionistAppointmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'book' ? 'book' : 'manage';
  const preselectedPatientId = searchParams.get('patient') || '';
  const focusAppointmentId = searchParams.get('appointment') || '';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [notice, setNotice] = useState({ variant: 'success', message: '' });

  // Reference data shared between tabs
  const [patients, setPatients] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [availableDoctors, setAvailableDoctors] = useState([]);
  const [bills, setBills] = useState([]);

  // Manage tab state
  const [appointments, setAppointments] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [statusAction, setStatusAction] = useState(null); // { appointment, status: 'confirmed' | 'cancelled' }
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [loadingRescheduleSlots, setLoadingRescheduleSlots] = useState(false);
  const [rescheduleSlotError, setRescheduleSlotError] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');

  // Book Appointment tab state
  const [patientSearch, setPatientSearch] = useState('');
  const [bookPatientId, setBookPatientId] = useState(preselectedPatientId);
  const [bookDepartmentId, setBookDepartmentId] = useState('');
  const [bookDoctorId, setBookDoctorId] = useState('');
  const [bookDate, setBookDate] = useState(getTodayIso());
  const [bookSlots, setBookSlots] = useState([]);
  const [loadingBookSlots, setLoadingBookSlots] = useState(false);
  const [bookSlotsError, setBookSlotsError] = useState('');
  const [bookSlotTime, setBookSlotTime] = useState('');
  const [bookReason, setBookReason] = useState('');
  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState('');
  const [bookedAppointment, setBookedAppointment] = useState(null);

  const todayIso = getTodayIso();

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load reference data (patients, departments, doctors, bills)

  // Load reference data
  useEffect(() => {
    let active = true;

    Promise.all([
      listPatients().catch(() => ({ data: [] })),
      listDepartments().catch(() => ({ data: [] })),
      listDoctors().catch(() => ({ data: [] })),
      listBills().catch(() => ({ data: [] })),
      listDoctors({
        is_available: 'true',
      }).catch(() => ({ data: [] })),
    ]).then(([patRes, deptRes, docRes, billRes, availableRes]) => {
      if (!active) return;

      setPatients(
        Array.isArray(patRes?.data) ? patRes.data : []
      );

      setDepartments(
        Array.isArray(deptRes?.data) ? deptRes.data : []
      );

      setDoctors(
        Array.isArray(docRes?.data) ? docRes.data : []
      );

      setBills(
        Array.isArray(billRes?.data) ? billRes.data : []
      );

      setAvailableDoctors(
        Array.isArray(availableRes?.data)
          ? availableRes.data
          : []
      );
    });

    return () => {
      active = false;
    };
  }, [refreshTick]);

  const reload = useCallback(() => {
    setLoadingList(true);
    setListError('');
    setRefreshTick((tick) => tick + 1);
  }, []);

  // Load filtered appointments
  useEffect(() => {
    let active = true;
    listAppointments({
      search: searchQuery,
      date: dateFilter,
      doctor: doctorFilter,
      status: statusFilter,
    })
      .then((response) => {
        if (!active) return;
        const list = Array.isArray(response?.data) ? response.data : [];
        setAppointments(list);
        if (focusAppointmentId) {
          const match = list.find(
            (a) => String(a.id) === String(focusAppointmentId)
          );
          if (match) setSelectedAppointment(match);
        }
      })
      .catch((err) => {
        if (active) {
          setListError(
            parseApiError(err, 'Failed to load appointments.').message
          );
        }
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });

    return () => {
      active = false;
    };
  }, [searchQuery, dateFilter, doctorFilter, statusFilter, refreshTick, focusAppointmentId]);

  const refreshBookSlots = useCallback((docId, dateStr) => {
    if (!docId || !dateStr) {
      setBookSlots([]);
      setBookSlotsError('');
      return;
    }
    setLoadingBookSlots(true);
    setBookSlotsError('');
    setBookSlots([]);
    setBookSlotTime('');

    getAvailableSlots(docId, dateStr)
      .then((response) => {
        setBookSlots(
          Array.isArray(response?.available_slots)
            ? response.available_slots
            : []
        );
      })
      .catch((err) => {
        setBookSlotsError(
          parseApiError(err, 'Unable to load available slots.').message
        );
      })
      .finally(() => {
        setLoadingBookSlots(false);
      });
  }, []);

  // Automatically fetch slots whenever booking doctor or date changes
  useEffect(() => {
    if (activeTab !== 'book' || !bookDoctorId || !bookDate) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      setLoadingBookSlots(true);
      setBookSlotsError('');
      setBookSlots([]);
      setBookSlotTime('');

      getAvailableSlots(bookDoctorId, bookDate)
        .then((response) => {
          if (!active) return;
          setBookSlots(
            Array.isArray(response?.available_slots)
              ? response.available_slots
              : []
          );
        })
        .catch((err) => {
          if (active) {
            setBookSlotsError(
              parseApiError(err, 'Unable to load available slots.').message
            );
          }
        })
        .finally(() => {
          if (active) setLoadingBookSlots(false);
        });

    }, 0);
    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [activeTab, bookDoctorId, bookDate]);

  // Fetch reschedule slots whenever reschedule modal doctor or date changes
  useEffect(() => {
    if (!rescheduleTarget || !rescheduleDate) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      setLoadingRescheduleSlots(true);
      setRescheduleSlotError('');
      setRescheduleSlots([]);
      setRescheduleTime('');

      getAvailableSlots(rescheduleTarget.doctor, rescheduleDate)
        .then((response) => {
          if (!active) return;
          setRescheduleSlots(
            Array.isArray(response?.available_slots)
              ? response.available_slots
              : []
          );
        })
        .catch((err) => {
          if (active) {
            setRescheduleSlotError(
              parseApiError(err, 'Unable to fetch slots for this date.').message
            );
          }
        })
        .finally(() => {
          if (active) setLoadingRescheduleSlots(false);
        });

    }, 0);
    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [rescheduleTarget, rescheduleDate]);

  const billByAppointment = useMemo(() => {
    const map = new Map();
    for (const b of bills) {
      map.set(b.appointment, b);
    }
    return map;
  }, [bills]);

  const activeDepartments = useMemo(
    () => departments.filter((d) => d.is_active),
    [departments]
  );

  const doctorFilterOptions = useMemo(
    () => [
      { value: '', label: 'All doctors' },
      ...doctors.map((d) => ({
        value: String(d.id),
        label: `Dr. ${d.full_name}`,
      })),
    ],
    [doctors]
  );

  // Eligible available doctors belonging to selected active department

  const bookingDoctors = useMemo(() => {
    if (!bookDepartmentId) return [];

    return availableDoctors.filter(
      (d) =>
        String(d.department) === String(bookDepartmentId) &&
        d.is_available
    );
  }, [availableDoctors, bookDepartmentId]);


  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.full_name?.toLowerCase().includes(q) ||
        p.patient_id?.toLowerCase().includes(q) ||
        p.contact?.toLowerCase().includes(q)
    );
  }, [patients, patientSearch]);

  const selectedBookPatient = useMemo(
    () => patients.find((p) => String(p.id) === String(bookPatientId)) || null,
    [patients, bookPatientId]
  );
  const selectedBookDepartment = useMemo(
    () =>
      activeDepartments.find(
        (d) => String(d.id) === String(bookDepartmentId)
      ) || null,
    [activeDepartments, bookDepartmentId]
  );

  const selectedBookDoctor = useMemo(
    () =>
      bookingDoctors.find(
        (d) => String(d.id) === String(bookDoctorId)
      ) || null,
    [bookingDoctors, bookDoctorId]
  );

  const selectedBookSlot = useMemo(
    () => bookSlots.find((s) => s.start_time === bookSlotTime) || null,
    [bookSlots, bookSlotTime]
  );

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return appointments.slice(start, start + PAGE_SIZE);
  }, [appointments, page]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'book') next.set('tab', 'book');
    else next.delete('tab');
    next.delete('appointment');
    setSearchParams(next, { replace: true });
  };

  const handleConfirmStatus = async () => {
    if (!statusAction) return;
    setUpdatingStatus(true);
    setNotice({ variant: 'success', message: '' });
    try {
      const { appointment, status } = statusAction;
      await updateAppointmentStatus(appointment.id, status);
      setNotice({
        variant: 'success',
        message:
          status === 'confirmed'
            ? `Appointment for ${appointment.patient_name} confirmed.`
            : `Appointment for ${appointment.patient_name} cancelled.`,
      });
      setStatusAction(null);
      if (selectedAppointment?.id === appointment.id) {
        setSelectedAppointment(null);
      }
      reload();
    } catch (err) {
      setNotice({
        variant: 'error',
        message: parseApiError(err, 'Failed to update appointment status.').message,
      });
      setStatusAction(null);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const openRescheduleModal = (appt) => {
    setRescheduleTarget(appt);
    setRescheduleDate(appt.appointment_date >= todayIso ? appt.appointment_date : todayIso);
    setRescheduleTime('');
    setRescheduleError('');
    setRescheduleSlotError('');
  };

  const handleSubmitReschedule = async (event) => {
    event.preventDefault();
    if (!rescheduleTarget || !rescheduleDate || !rescheduleTime) {
      setRescheduleError('Please select a new date and available time slot.');
      return;
    }

    setRescheduling(true);
    setRescheduleError('');
    try {
      await rescheduleAppointment(rescheduleTarget.id, {
        appointment_date: rescheduleDate,
        appointment_time: rescheduleTime,
      });
      setNotice({
        variant: 'success',
        message: `Appointment for ${rescheduleTarget.patient_name} rescheduled and reset to Pending status.`,
      });
      setRescheduleTarget(null);
      setSelectedAppointment(null);
      reload();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to reschedule appointment.');
      setRescheduleError(parsed.message);
      if (parsed.status === 409 || parsed.status === 400) {
        // Refresh slots for the selected date in case the slot was taken
        getAvailableSlots(rescheduleTarget.doctor, rescheduleDate)
          .then((res) =>
            setRescheduleSlots(
              Array.isArray(res?.available_slots) ? res.available_slots : []
            )
          )
          .catch(() => { });
        setRescheduleTime('');
      }
    } finally {
      setRescheduling(false);
    }
  };

  const handleSubmitBooking = async (event) => {
    event.preventDefault();
    setBookError('');
    if (!bookPatientId) {
      setBookError('Please select a patient.');
      return;
    }
    if (!selectedBookDoctor) {
      setBookError('Please select an available doctor.');
      return;
    }
    if (!bookDate || bookDate < todayIso) {
      setBookError('Please choose today or a future date.');
      return;
    }
    if (!bookSlotTime) {
      setBookError('Please select an available time slot.');
      return;
    }

    setBooking(true);
    try {
      const response = await bookAppointment({
        patient: Number(bookPatientId),
        doctor: Number(bookDoctorId),
        appointment_date: bookDate,
        appointment_time: bookSlotTime,
        reason: bookReason.trim(),
      });
      setBookedAppointment(response?.data || null);
      setBookSlotTime('');
      setBookReason('');
      reload();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to book appointment.');
      setBookError(parsed.message);
      if (parsed.status === 409 || parsed.status === 400) {
        refreshBookSlots(bookDoctorId, bookDate);
      }
    } finally {
      setBooking(false);
    }
  };

  const columns = [
    {
      key: 'patient',
      label: 'Patient',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
            {row.patient_name || '—'}
          </p>
          <p className="font-mono text-xs text-[#71717A] dark:text-[#94A3B8]">
            {row.patient_code || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'doctor',
      label: 'Doctor & Dept',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
            Dr. {row.doctor_name || '—'}
          </p>
          <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            {row.department_name || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'schedule',
      label: 'Date & Time',
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
            {formatDateIN(row.appointment_date)}
          </p>
          <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            {formatTimeIN(row.appointment_time)} · {row.slot_duration} min
          </p>
        </div>
      ),
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (row) => (
        <span className="line-clamp-2 max-w-[200px] text-[#71717A] dark:text-[#94A3B8]">
          {row.reason || 'General consultation'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => {
        const isPast = isAppointmentTimeArrived(
          row.appointment_date,
          row.appointment_time
        );
        const canConfirm = row.status === 'pending' && !isPast;
        const canReschedule =
          row.status === 'pending' || row.status === 'confirmed';
        const canCancel =
          row.status === 'pending' || row.status === 'confirmed';
        const existingBill = billByAppointment.get(row.id);

        return (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => setSelectedAppointment(row)}
              title="View details"
              aria-label={`View appointment for ${row.patient_name}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
            >
              <Eye className="h-4 w-4" strokeWidth={1.8} />
            </button>

            {canConfirm && (
              <button
                type="button"
                onClick={() =>
                  setStatusAction({ appointment: row, status: 'confirmed' })
                }
                title="Confirm appointment"
                aria-label={`Confirm appointment for ${row.patient_name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4295A1] hover:bg-[#DBEFED] dark:text-[#80C5CD] dark:hover:bg-[#263640] cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />
              </button>
            )}

            {canReschedule && (
              <button
                type="button"
                onClick={() => openRescheduleModal(row)}
                title="Reschedule appointment"
                aria-label={`Reschedule appointment for ${row.patient_name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-amber-50 hover:text-amber-700 dark:text-[#94A3B8] dark:hover:bg-amber-950/40 dark:hover:text-amber-300 cursor-pointer"
              >
                <CalendarClock className="h-4 w-4" strokeWidth={1.8} />
              </button>
            )}

            {canCancel && (
              <button
                type="button"
                onClick={() =>
                  setStatusAction({ appointment: row, status: 'cancelled' })
                }
                title="Cancel appointment"
                aria-label={`Cancel appointment for ${row.patient_name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-rose-50 hover:text-rose-700 dark:text-[#94A3B8] dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
              >
                <XCircle className="h-4 w-4" strokeWidth={1.8} />
              </button>
            )}

            {row.status === 'completed' && existingBill && (
              <Link
                to={`/receptionist/billing?view=${existingBill.id}`}
                title="View bill"
                aria-label={`View bill for ${row.patient_name}`}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#CCE5E7] bg-[#DBEFED]/60 px-2 text-xs font-medium text-[#28636C] hover:bg-[#DBEFED] dark:border-[#30434D] dark:bg-[#263640] dark:text-[#80C5CD]"
              >
                <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                Bill
              </Link>
            )}

            {row.status === 'completed' && !existingBill && (
              <Link
                to={`/receptionist/billing?createFor=${row.id}`}
                title="Create bill"
                aria-label={`Create bill for ${row.patient_name}`}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#4295A1]/40 bg-white px-2 text-xs font-medium text-[#4295A1] hover:bg-[#DBEFED]/50 dark:border-[#80C5CD]/40 dark:bg-[#1B2933] dark:text-[#80C5CD]"
              >
                <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                Create Bill
              </Link>
            )}
          </div>
        );
      },
    },
  ];

  const selectedApptBill = selectedAppointment
    ? billByAppointment.get(selectedAppointment.id)
    : null;
  const selectedApptIsPast = selectedAppointment
    ? isAppointmentTimeArrived(
      selectedAppointment.appointment_date,
      selectedAppointment.appointment_time
    )
    : false;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appointments"
        subtitle="Book new appointments from live doctor slots and manage confirmations, rescheduling, and cancellations."
        actions={
          <>
            <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-white p-1 dark:border-[#30434D] dark:bg-[#1B2933]">
              <button
                type="button"
                onClick={() => switchTab('manage')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium cursor-pointer ${activeTab === 'manage'
                  ? 'bg-[#DBEFED] text-[#28636C] dark:bg-[#4295A1]/25 dark:text-[#80C5CD]'
                  : 'text-[#71717A] hover:text-[#222222] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                  }`}
              >
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                Manage
              </button>
              <button
                type="button"
                onClick={() => switchTab('book')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium cursor-pointer ${activeTab === 'book'
                  ? 'bg-[#DBEFED] text-[#28636C] dark:bg-[#4295A1]/25 dark:text-[#80C5CD]'
                  : 'text-[#71717A] hover:text-[#222222] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                  }`}
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Book New
              </button>
            </div>
            {activeTab === 'manage' && (
              <Button
                variant="outline"
                size="sm"
                leftIcon={RefreshCw}
                onClick={reload}
                loading={loadingList}
              >
                Refresh
              </Button>
            )}
          </>
        }
      />

      {notice.message && (
        <ErrorAlert
          variant={notice.variant}
          message={notice.message}
          onDismiss={() => setNotice({ variant: 'success', message: '' })}
        />
      )}

      {activeTab === 'manage' ? (
        <>
          {listError && (
            <ErrorAlert variant="error" message={listError} onRetry={reload} />
          )}

          <Card padding="none" className="overflow-hidden">
            <div className="grid grid-cols-1 gap-3 border-b border-[#E5E7EB] p-4 sm:grid-cols-2 xl:grid-cols-[1fr_160px_190px_150px_auto] xl:items-center dark:border-[#30434D]">
              <Input
                name="search_appointment"
                placeholder="Search patient, ID, or doctor..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                leftIcon={Search}
                aria-label="Search appointments"
              />
              <Input
                name="date_filter"
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by date"
              />
              <Select
                name="doctor_filter"
                value={doctorFilter}
                onChange={(e) => {
                  setDoctorFilter(e.target.value);
                  setPage(1);
                }}
                options={doctorFilterOptions}
                aria-label="Filter by doctor"
              />
              <Select
                name="status_filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                options={STATUS_FILTER_OPTIONS}
                aria-label="Filter by status"
              />
              <div className="flex items-center justify-between gap-2 xl:justify-end">
                {(searchInput || dateFilter || doctorFilter || statusFilter) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSearchInput('');
                      setSearchQuery('');
                      setDateFilter('');
                      setDoctorFilter('');
                      setStatusFilter('');
                      setPage(1);
                    }}
                  >
                    Clear
                  </Button>
                )}
                <span className="text-xs font-medium text-[#71717A] whitespace-nowrap dark:text-[#94A3B8]">
                  {appointments.length}{' '}
                  {appointments.length === 1 ? 'visit' : 'visits'}
                </span>
              </div>
            </div>

            <DataTable
              columns={columns}
              data={paginated}
              keyField="id"
              loading={loadingList}
              emptyIcon={CalendarDays}
              emptyTitle="No appointments found"
              emptyDescription="Try clearing filters or book a new appointment."
            />

            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              totalItems={appointments.length}
              onPageChange={setPage}
            />
          </Card>
        </>
      ) : bookedAppointment ? (
        <Card padding="lg" className="mx-auto max-w-xl text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DBEFED] text-[#4295A1] dark:bg-[#263640] dark:text-[#80C5CD]">
            <CheckCircle2 className="h-7 w-7" strokeWidth={1.8} />
          </div>
          <h3 className="mt-4 font-display text-xl font-semibold text-[#222222] dark:text-[#F1F5F9]">
            Appointment Booked
          </h3>
          <p className="mt-1.5 text-sm text-[#71717A] dark:text-[#94A3B8]">
            The appointment has been created with{' '}
            <strong className="text-[#222222] dark:text-[#F1F5F9]">
              Pending
            </strong>{' '}
            status.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F7FAFA] p-4 text-left text-sm dark:border-[#30434D] dark:bg-[#142129]">
            <div>
              <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">Patient</p>
              <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
                {bookedAppointment.patient_name}
              </p>
              <p className="font-mono text-xs text-[#71717A] dark:text-[#94A3B8]">
                {bookedAppointment.patient_code}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">Doctor</p>
              <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
                Dr. {bookedAppointment.doctor_name}
              </p>
              <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                {bookedAppointment.department_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                Date &amp; Time
              </p>
              <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
                {formatDateIN(bookedAppointment.appointment_date)} ·{' '}
                {formatTimeIN(bookedAppointment.appointment_time)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">Status</p>
              <div className="mt-0.5">
                <StatusBadge status={bookedAppointment.status} />
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              onClick={() => {
                setBookedAppointment(null);
                switchTab('manage');
              }}
            >
              View Appointments
            </Button>
            <Button
              variant="outline"
              onClick={() => setBookedAppointment(null)}
            >
              Book Another
            </Button>
          </div>
        </Card>
      ) : (
        /* Booking Form */
        <form onSubmit={handleSubmitBooking} className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
          <Card padding="lg" className="space-y-6">
            {bookError && <ErrorAlert variant="error" message={bookError} />}

            {/* Step 1: Patient */}
            <section className="space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
                1. Select Active Patient
              </h3>
              <Input
                name="patient_search"
                placeholder="Filter patients by name, ID, or contact..."
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                leftIcon={Search}
              />
              <Select
                label="Patient"
                name="patient"
                placeholder="Choose a patient"
                value={bookPatientId}
                onChange={(e) => setBookPatientId(e.target.value)}
                options={filteredPatients.map((p) => ({
                  value: String(p.id),
                  label: `${p.full_name} (${p.patient_id}) · ${p.contact}`,
                }))}
                required
              />
            </section>

            {/* Step 2: Department & Doctor */}
            <section className="space-y-3 border-t border-[#E5E7EB] pt-5 dark:border-[#30434D]">
              <h3 className="font-display text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
                2. Select Department &amp; Doctor
              </h3>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Select
                  label="Department"
                  name="department"
                  placeholder="Select active department"
                  value={bookDepartmentId}
                  onChange={(e) => {
                    setBookDepartmentId(e.target.value);
                    setBookDoctorId('');
                    setBookSlots([]);
                    setBookSlotTime('');
                  }}
                  options={activeDepartments.map((d) => ({
                    value: String(d.id),
                    label: d.name,
                  }))}
                  required
                />
                <Select
                  label="Doctor"
                  name="doctor"
                  placeholder={
                    !bookDepartmentId
                      ? 'Select department first'
                      : bookingDoctors.length === 0
                        ? 'No available doctors'
                        : 'Select available doctor'
                  }
                  value={bookDoctorId}
                  onChange={(e) => {
                    setBookDoctorId(e.target.value);
                    setBookSlotTime('');
                  }}
                  disabled={!bookDepartmentId || bookingDoctors.length === 0}
                  options={bookingDoctors.map((d) => ({
                    value: String(d.id),
                    label: `Dr. ${d.full_name} — ${formatCurrencyINR(
                      d.consultation_fee
                    )}`,
                  }))}
                  required
                />
              </div>
            </section>

            {/* Step 3: Date & Slots */}
            <section className="space-y-3 border-t border-[#E5E7EB] pt-5 dark:border-[#30434D]">
              <h3 className="font-display text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
                3. Pick Date &amp; Available Slot
              </h3>
              <div className="sm:max-w-xs">
                <Input
                  label="Appointment Date"
                  name="appointment_date"
                  type="date"
                  min={todayIso}
                  value={bookDate}
                  onChange={(e) => {
                    setBookDate(e.target.value);
                    setBookSlotTime('');
                  }}
                  required
                />
              </div>

              {bookDoctorId && bookDate && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-medium text-[#71717A] dark:text-[#94A3B8]">
                    Available Time Slots
                  </p>
                  {loadingBookSlots ? (
                    <LoadingSpinner size="sm" label="Checking available slots..." />
                  ) : bookSlotsError ? (
                    <ErrorAlert
                      variant="error"
                      message={bookSlotsError}
                      onRetry={() => refreshBookSlots(bookDoctorId, bookDate)}
                    />
                  ) : bookSlots.length === 0 ? (
                    <ErrorAlert
                      variant="info"
                      message="No available slots for this doctor on the selected date. Try another date or doctor."
                    />
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                      {bookSlots.map((slot) => {
                        const isSelected = bookSlotTime === slot.start_time;
                        return (
                          <button
                            key={slot.start_time}
                            type="button"
                            onClick={() => setBookSlotTime(slot.start_time)}
                            className={`flex flex-col items-center rounded-xl border px-3 py-2.5 text-center cursor-pointer ${isSelected
                              ? 'border-[#4295A1] bg-[#4295A1] text-white dark:border-[#80C5CD] dark:bg-[#4295A1]'
                              : 'border-[#E5E7EB] bg-[#F7FAFA] text-[#222222] hover:border-[#4295A1]/60 hover:bg-[#DBEFED]/40 dark:border-[#30434D] dark:bg-[#142129] dark:text-[#F1F5F9] dark:hover:border-[#80C5CD]/50'
                              }`}
                          >
                            <span className="inline-flex items-center gap-1 text-xs font-semibold">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {formatTimeIN(slot.start_time)}
                            </span>
                            <span
                              className={`mt-0.5 text-[10px] ${isSelected
                                ? 'text-white/90'
                                : 'text-[#71717A] dark:text-[#94A3B8]'
                                }`}
                            >
                              to {formatTimeIN(slot.end_time)} ·{' '}
                              {slot.slot_duration}m
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Step 4: Reason */}
            <section className="space-y-3 border-t border-[#E5E7EB] pt-5 dark:border-[#30434D]">
              <Textarea
                label="Reason for Visit (Optional)"
                name="reason"
                rows={2}
                placeholder="Brief reason or symptoms noted at booking"
                value={bookReason}
                onChange={(e) => setBookReason(e.target.value)}
              />
            </section>
          </Card>

          {/* Booking Review Summary */}
          <aside className="space-y-4">
            <Card className="sticky top-22 space-y-4">
              <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
                Booking Summary
              </h3>

              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Patient
                  </dt>
                  <dd className="font-medium text-[#222222] dark:text-[#F1F5F9]">
                    {selectedBookPatient
                      ? `${selectedBookPatient.full_name} (${selectedBookPatient.patient_id})`
                      : 'Not selected'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Department
                  </dt>
                  <dd className="font-medium text-[#222222] dark:text-[#F1F5F9]">
                    {selectedBookDepartment?.name || 'Not selected'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Doctor
                  </dt>
                  <dd className="font-medium text-[#222222] dark:text-[#F1F5F9]">
                    {selectedBookDoctor
                      ? `Dr. ${selectedBookDoctor.full_name}`
                      : 'Not selected'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Estimated Consultation Fee
                  </dt>
                  <dd className="font-semibold text-[#28636C] dark:text-[#80C5CD]">
                    {selectedBookDoctor
                      ? formatCurrencyINR(selectedBookDoctor.consultation_fee)
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Date &amp; Slot
                  </dt>
                  <dd className="font-medium text-[#222222] dark:text-[#F1F5F9]">
                    {selectedBookSlot
                      ? `${formatDateIN(bookDate)} · ${formatTimeIN(
                        selectedBookSlot.start_time
                      )} – ${formatTimeIN(selectedBookSlot.end_time)}`
                      : bookDate
                        ? formatDateIN(bookDate)
                        : 'Not selected'}
                  </dd>
                </div>
              </dl>

              <Button
                ype="submit"
                fullWidth
                size="lg"
                shape="pill"
                loading={booking}
                disabled={
                  !bookPatientId ||
                  !selectedBookDoctor ||
                  !bookSlotTime ||
                  loadingBookSlots
                }
              >
                {booking ? 'Booking...' : 'Confirm Booking'}
              </Button>
              <p className="text-center text-[11px] text-[#71717A] dark:text-[#94A3B8]">
                New bookings start in Pending status and can be confirmed once
                scheduled.
              </p>
            </Card>
          </aside>
        </form>
      )}

      {/* Appointment Details Modal */}
      <Modal
        open={Boolean(selectedAppointment)}
        size="lg"
        title={
          selectedAppointment
            ? `Appointment — ${selectedAppointment.patient_name}`
            : 'Appointment Details'
        }
        subtitle={
          selectedAppointment
            ? `${selectedAppointment.patient_code} · ${formatDateIN(
              selectedAppointment.appointment_date
            )} at ${formatTimeIN(selectedAppointment.appointment_time)}`
            : ''
        }
        onClose={() => setSelectedAppointment(null)}
        footer={
          selectedAppointment && (
            <>
              {selectedAppointment.status === 'pending' && !selectedApptIsPast && (
                <Button
                  size="sm"
                  leftIcon={CheckCircle2}
                  onClick={() =>
                    setStatusAction({
                      appointment: selectedAppointment,
                      status: 'confirmed',
                    })
                  }
                >
                  Confirm
                </Button>
              )}
              {(selectedAppointment.status === 'pending' ||
                selectedAppointment.status === 'confirmed') && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={CalendarClock}
                      onClick={() => openRescheduleModal(selectedAppointment)}
                    >
                      Reschedule
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      leftIcon={XCircle}
                      onClick={() =>
                        setStatusAction({
                          appointment: selectedAppointment,
                          status: 'cancelled',
                        })
                      }
                    >
                      Cancel
                    </Button>
                  </>
                )}
              {selectedAppointment.status === 'completed' &&
                (selectedApptBill ? (
                  <Link to={`/receptionist/billing?view=${selectedApptBill.id}`}>
                    <Button size="sm" leftIcon={ReceiptText}>
                      View Bill
                    </Button>
                  </Link>
                ) : (
                  <Link
                    to={`/receptionist/billing?createFor=${selectedAppointment.id}`}
                  >
                    <Button size="sm" leftIcon={ReceiptText}>
                      Create Bill
                    </Button>
                  </Link>
                ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedAppointment(null)}
              >
                Close
              </Button>
            </>
          )
        }
      >
        {selectedAppointment && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F7FAFA] p-4 sm:grid-cols-2 dark:border-[#30434D] dark:bg-[#142129]">
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Patient
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {selectedAppointment.patient_name}
                </p>
                <p className="font-mono text-xs text-[#71717A] dark:text-[#94A3B8]">
                  {selectedAppointment.patient_code}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Status
                </p>
                <div className="mt-1">
                  <StatusBadge status={selectedAppointment.status} />
                </div>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Doctor &amp; Department
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  Dr. {selectedAppointment.doctor_name}
                </p>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  {selectedAppointment.department_name}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Date, Time &amp; Duration
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {formatDateIN(selectedAppointment.appointment_date)} ·{' '}
                  {formatTimeIN(selectedAppointment.appointment_time)} (
                  {selectedAppointment.slot_duration} min)
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Reason for Visit
                </p>
                <p className="mt-0.5 text-sm text-[#222222] dark:text-[#F1F5F9]">
                  {selectedAppointment.reason || 'General consultation'}
                </p>
              </div>
            </div>

            {selectedAppointment.status === 'pending' && selectedApptIsPast && (
              <ErrorAlert
                variant="info"
                message="Past appointments cannot be confirmed. You may reschedule to a future slot or cancel this booking."
              />
            )}
          </div>
        )}
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        size="lg"
        title="Reschedule Appointment"
        subtitle={
          rescheduleTarget
            ? `${rescheduleTarget.patient_name} with Dr. ${rescheduleTarget.doctor_name}`
            : ''
        }
        onClose={() => {
          if (!rescheduling) setRescheduleTarget(null);
        }}
        disableClose={rescheduling}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRescheduleTarget(null)}
              disabled={rescheduling}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              type="submit"
              form="reschedule-form"
              loading={rescheduling}
              disabled={!rescheduleDate || !rescheduleTime}
            >
              {rescheduling ? 'Rescheduling...' : 'Save New Time'}
            </Button>
          </>
        }
      >
        <form
          id="reschedule-form"
          onSubmit={handleSubmitReschedule}
          className="space-y-4"
        >
          <ErrorAlert
            variant="info"
            message="Rescheduling keeps the same doctor and resets the appointment status back to Pending. The currently occupied slot will not appear in the available slot list. Appointments with an existing consultation cannot be rescheduled."
          />

          {rescheduleError && (
            <ErrorAlert variant="error" message={rescheduleError} />
          )}

          <div className="sm:max-w-xs">
            <Input
              label="New Date"
              name="reschedule_date"
              type="date"
              min={todayIso}
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#71717A] dark:text-[#94A3B8]">
              Available Slots
            </p>
            {loadingRescheduleSlots ? (
              <LoadingSpinner size="sm" label="Loading slots..." />
            ) : rescheduleSlotError ? (
              <ErrorAlert variant="error" message={rescheduleSlotError} />
            ) : rescheduleSlots.length === 0 ? (
              <ErrorAlert
                variant="info"
                message="No open slots found for this date."
              />
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {rescheduleSlots.map((slot) => {
                  const selected = rescheduleTime === slot.start_time;
                  return (
                    <button
                      key={slot.start_time}
                      type="button"
                      onClick={() => setRescheduleTime(slot.start_time)}
                      className={`rounded-xl border px-3 py-2 text-center text-xs font-medium cursor-pointer ${selected
                        ? 'border-[#4295A1] bg-[#4295A1] text-white'
                        : 'border-[#E5E7EB] bg-[#F7FAFA] text-[#222222] hover:border-[#4295A1]/60 dark:border-[#30434D] dark:bg-[#142129] dark:text-[#F1F5F9]'
                        }`}
                    >
                      {formatTimeIN(slot.start_time)} –{' '}
                      {formatTimeIN(slot.end_time)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Confirm / Cancel Status Dialog */}
      <ConfirmDialog
        open={Boolean(statusAction)}
        title={
          statusAction?.status === 'confirmed'
            ? `Confirm appointment for ${statusAction?.appointment?.patient_name}?`
            : `Cancel appointment for ${statusAction?.appointment?.patient_name}?`
        }
        description={
          statusAction?.status === 'confirmed'
            ? 'Confirming this visit enables the doctor to access patient medical history and begin consultation once the scheduled time arrives.'
            : 'Cancelled appointments cannot be reopened. Appointments with an existing consultation will be rejected by the backend.'
        }
        confirmLabel={
          updatingStatus
            ? 'Updating...'
            : statusAction?.status === 'confirmed'
              ? 'Confirm Appointment'
              : 'Cancel Appointment'
        }
        variant={statusAction?.status === 'confirmed' ? 'primary' : 'danger'}
        loading={updatingStatus}
        onConfirm={handleConfirmStatus}
        onCancel={() => {
          if (!updatingStatus) setStatusAction(null);
        }}
      />
    </div>
  );
}
