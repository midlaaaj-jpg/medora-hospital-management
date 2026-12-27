import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Eye,
  Pill,
  RefreshCw,
  Search,
  Stethoscope,
  UserCheck,
  XCircle,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ErrorAlert from '../../components/common/ErrorAlert';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import {
  listAppointments,
  updateAppointmentStatus,
} from '../../api/appointmentsApi';
import { listConsultations } from '../../api/consultationsApi';
import { listPrescriptions } from '../../api/prescriptionsApi';
import { parseApiError } from '../../utils/errors';
import {
  formatDateIN,
  formatTimeIN,
  isAppointmentTimeArrived,
} from '../../utils/format';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PAGE_SIZE = 10;

export default function DoctorAppointmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const focusAppointmentId = searchParams.get('appointment');

  const [appointments, setAppointments] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ variant: 'success', message: '' });
  const [refreshTick, setRefreshTick] = useState(0);

  // Real backend query filters
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  // Details modal & status confirmation dialogs
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [statusAction, setStatusAction] = useState(null); // { appointment, status: 'completed' | 'cancelled' }
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      listAppointments({
        search: searchQuery,
        date: dateFilter,
        status: statusFilter,
      }),
      listConsultations().catch(() => ({ data: [] })),
      listPrescriptions().catch(() => ({ data: [] })),
    ])
      .then(([apptRes, consultRes, rxRes]) => {
        if (!active) return;
        const apptList = Array.isArray(apptRes?.data) ? apptRes.data : [];
        setAppointments(apptList);
        setConsultations(Array.isArray(consultRes?.data) ? consultRes.data : []);
        setPrescriptions(Array.isArray(rxRes?.data) ? rxRes.data : []);

        if (focusAppointmentId) {
          const match = apptList.find(
            (a) => String(a.id) === String(focusAppointmentId)
          );
          if (match) setSelectedAppointment(match);
        }
      })
      .catch((err) => {
        if (active) {
          setError(parseApiError(err, 'Failed to load appointments.').message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchQuery, dateFilter, statusFilter, refreshTick, focusAppointmentId]);

  const consultationByAppointment = useMemo(() => {
    const map = new Map();
    for (const c of consultations) {
      map.set(c.appointment, c);
    }
    return map;
  }, [consultations]);

  const prescriptionByConsultation = useMemo(() => {
    const map = new Map();
    for (const p of prescriptions) {
      map.set(p.consultation, p);
    }
    return map;
  }, [prescriptions]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return appointments.slice(start, start + PAGE_SIZE);
  }, [appointments, page]);

  const closeDetails = () => {
    setSelectedAppointment(null);
    if (focusAppointmentId) {
      const next = new URLSearchParams(searchParams);
      next.delete('appointment');
      setSearchParams(next, { replace: true });
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!statusAction) return;
    setUpdatingStatus(true);
    setNotice({ variant: 'success', message: '' });
    try {
      const { appointment, status } = statusAction;
      await updateAppointmentStatus(appointment.id, status);
      setNotice({
        variant: 'success',
        message:
          status === 'completed'
            ? `Appointment for ${appointment.patient_name} marked as completed. Consultation and prescription are now read-only and visible to the patient.`
            : `Appointment for ${appointment.patient_name} has been cancelled.`,
      });
      setStatusAction(null);
      if (selectedAppointment?.id === appointment.id) {
        closeDetails();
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

  const getAppointmentWorkflow = (appt) => {
    const consultation = consultationByAppointment.get(appt.id) || null;
    const prescription = consultation
      ? prescriptionByConsultation.get(consultation.id) || null
      : null;
    const timeArrived = isAppointmentTimeArrived(
      appt.appointment_date,
      appt.appointment_time
    );
    const isConfirmed = appt.status === 'confirmed';
    const isPending = appt.status === 'pending';

    return {
      consultation,
      prescription,
      timeArrived,
      canViewPatient: isConfirmed,
      canStartConsultation: isConfirmed && !consultation && timeArrived,
      canComplete: isConfirmed && Boolean(consultation) && timeArrived,
      canCancel: (isPending || isConfirmed) && !consultation,
    };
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
        <span className="line-clamp-2 max-w-[220px] text-[#71717A] dark:text-[#94A3B8]">
          {row.reason || 'General consultation'}
        </span>
      ),
    },
    {
      key: 'records',
      label: 'Clinical Records',
      render: (row) => {
        const wf = getAppointmentWorkflow(row);
        if (!wf.consultation && !wf.prescription) {
          return (
            <span className="text-xs text-[#71717A] dark:text-[#94A3B8]">
              None yet
            </span>
          );
        }
        return (
          <div className="flex flex-wrap gap-1.5">
            {wf.consultation && (
              <Link
                to={`/doctor/consultations?view=${wf.consultation.id}`}
                className="inline-flex items-center gap-1 rounded-full border border-[#CCE5E7] bg-[#DBEFED]/70 px-2 py-0.5 text-[11px] font-medium text-[#28636C] hover:bg-[#DBEFED] dark:border-[#30434D] dark:bg-[#263640] dark:text-[#80C5CD]"
              >
                <ClipboardList className="h-3 w-3" aria-hidden="true" />
                Consultation
              </Link>
            )}
            {wf.prescription && (
              <Link
                to={`/doctor/prescriptions?view=${wf.prescription.id}`}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <Pill className="h-3 w-3" aria-hidden="true" />
                Prescription
              </Link>
            )}
          </div>
        );
      },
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
        const wf = getAppointmentWorkflow(row);
        return (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => setSelectedAppointment(row)}
              title="View appointment details"
              aria-label={`View appointment for ${row.patient_name}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
            >
              <Eye className="h-4 w-4" strokeWidth={1.8} />
            </button>

            {wf.canViewPatient && (
              <Link
                to={`/doctor/patients?patient=${row.patient}`}
                title="View patient details & history"
                aria-label={`Patient history for ${row.patient_name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD]"
              >
                <UserCheck className="h-4 w-4" strokeWidth={1.8} />
              </Link>
            )}

            {wf.canStartConsultation && (
              <Link
                to={`/doctor/consultations?createFor=${row.id}`}
                title="Start consultation"
                aria-label={`Start consultation for ${row.patient_name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4295A1] hover:bg-[#DBEFED] dark:text-[#80C5CD] dark:hover:bg-[#263640]"
              >
                <Stethoscope className="h-4 w-4" strokeWidth={1.8} />
              </Link>
            )}

            {wf.canComplete && (
              <button
                type="button"
                onClick={() =>
                  setStatusAction({ appointment: row, status: 'completed' })
                }
                title="Complete appointment"
                aria-label={`Complete appointment for ${row.patient_name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />
              </button>
            )}

            {wf.canCancel && (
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
          </div>
        );
      },
    },
  ];

  const selectedWorkflow = selectedAppointment
    ? getAppointmentWorkflow(selectedAppointment)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appointments"
        subtitle="Manage your assigned appointments, launch consultations, and complete visits."
        actions={
          <Button
            variant="outline"
            size="sm"
            leftIcon={RefreshCw}
            onClick={reload}
            loading={loading}
          >
            Refresh
          </Button>
        }
      />

      {notice.message && (
        <ErrorAlert
          variant={notice.variant}
          message={notice.message}
          onDismiss={() => setNotice({ variant: 'success', message: '' })}
        />
      )}

      {error && (
        <ErrorAlert variant="error" message={error} onRetry={reload} />
      )}

      <Card padding="none" className="overflow-hidden">
        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 gap-3 border-b border-[#E5E7EB] p-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_180px_auto] lg:items-center dark:border-[#30434D]">
          <Input
            name="search_appointment"
            placeholder="Search patient name or patient ID..."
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
            aria-label="Filter by appointment date"
          />

          <Select
            name="status_filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={STATUS_OPTIONS}
            aria-label="Filter by status"
          />

          <div className="flex items-center justify-between gap-2 lg:justify-end">
            {(dateFilter || statusFilter || searchInput) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('');
                  setSearchQuery('');
                  setDateFilter('');
                  setStatusFilter('');
                  setPage(1);
                }}
              >
                Clear
              </Button>
            )}
            <span className="text-xs font-medium text-[#71717A] dark:text-[#94A3B8]">
              {appointments.length}{' '}
              {appointments.length === 1 ? 'appointment' : 'appointments'}
            </span>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={paginated}
          keyField="id"
          loading={loading}
          emptyIcon={CalendarDays}
          emptyTitle={
            searchQuery || dateFilter || statusFilter
              ? 'No matching appointments'
              : 'No appointments assigned'
          }
          emptyDescription={
            searchQuery || dateFilter || statusFilter
              ? 'Try adjusting your search, date, or status filter.'
              : 'Assigned appointments will appear here once booked.'
          }
        />

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={appointments.length}
          onPageChange={setPage}
        />
      </Card>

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
        onClose={closeDetails}
        footer={
          selectedAppointment && selectedWorkflow && (
            <>
              {selectedWorkflow.canCancel && (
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
                  Cancel Appointment
                </Button>
              )}
              {selectedWorkflow.canComplete && (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={CheckCircle2}
                  onClick={() =>
                    setStatusAction({
                      appointment: selectedAppointment,
                      status: 'completed',
                    })
                  }
                >
                  Complete Appointment
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={closeDetails}>
                Close
              </Button>
            </>
          )
        }
      >
        {selectedAppointment && selectedWorkflow && (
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
                  Date &amp; Time
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {formatDateIN(selectedAppointment.appointment_date)} ·{' '}
                  {formatTimeIN(selectedAppointment.appointment_time)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Slot Duration
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {selectedAppointment.slot_duration} minutes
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

            {/* Workflow Actions Panel */}
            <div className="flex flex-wrap gap-2.5">
              {selectedWorkflow.canViewPatient && (
                <Link to={`/doctor/patients?patient=${selectedAppointment.patient}`}>
                  <Button variant="outline" size="sm" leftIcon={UserCheck}>
                    Patient Details &amp; History
                  </Button>
                </Link>
              )}

              {selectedWorkflow.canStartConsultation && (
                <Link
                  to={`/doctor/consultations?createFor=${selectedAppointment.id}`}
                >
                  <Button variant="primary" size="sm" leftIcon={Stethoscope}>
                    Start Consultation
                  </Button>
                </Link>
              )}

              {selectedWorkflow.consultation && (
                <Link
                  to={`/doctor/consultations?view=${selectedWorkflow.consultation.id}`}
                >
                  <Button variant="secondary" size="sm" leftIcon={ClipboardList}>
                    View Consultation
                  </Button>
                </Link>
              )}

              {selectedWorkflow.prescription && (
                <Link
                  to={`/doctor/prescriptions?view=${selectedWorkflow.prescription.id}`}
                >
                  <Button variant="secondary" size="sm" leftIcon={Pill}>
                    View Prescription
                  </Button>
                </Link>
              )}

              {selectedWorkflow.consultation &&
                !selectedWorkflow.prescription &&
                selectedAppointment.status === 'confirmed' && (
                  <Link
                    to={`/doctor/prescriptions?createFor=${selectedWorkflow.consultation.id}`}
                  >
                    <Button variant="outline" size="sm" leftIcon={Pill}>
                      Add Prescription
                    </Button>
                  </Link>
                )}
            </div>

            {/* Contextual workflow guidance */}
            {selectedAppointment.status === 'pending' && (
              <ErrorAlert
                variant="info"
                message="This appointment is pending confirmation by an administrator or receptionist. Doctors cannot confirm pending appointments."
              />
            )}

            {selectedAppointment.status === 'confirmed' &&
              !selectedWorkflow.consultation &&
              !selectedWorkflow.timeArrived && (
                <ErrorAlert
                  variant="info"
                  message="Consultations can only be started once the scheduled appointment time has arrived."
                />
              )}

            {selectedAppointment.status === 'confirmed' &&
              selectedWorkflow.consultation && (
                <ErrorAlert
                  variant="info"
                  message="A consultation exists for this appointment, so it can no longer be cancelled. Review the consultation (and optional prescription), then mark the appointment completed when ready."
                />
              )}

            {(selectedAppointment.status === 'completed' ||
              selectedAppointment.status === 'cancelled') && (
              <ErrorAlert
                variant="info"
                message={`This appointment is ${selectedAppointment.status} and is in a terminal state. Further edits and status changes are not permitted.`}
              />
            )}
          </div>
        )}
      </Modal>

      {/* Complete / Cancel Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(statusAction)}
        title={
          statusAction?.status === 'completed'
            ? `Complete appointment for ${statusAction?.appointment?.patient_name}?`
            : `Cancel appointment for ${statusAction?.appointment?.patient_name}?`
        }
        description={
          statusAction?.status === 'completed'
            ? 'Completing this appointment makes its consultation and prescription visible to the patient and prevents any further editing. This action cannot be undone.'
            : 'This will cancel the appointment. Cancelled appointments cannot be reopened or confirmed later.'
        }
        confirmLabel={
          updatingStatus
            ? 'Updating...'
            : statusAction?.status === 'completed'
              ? 'Complete Appointment'
              : 'Cancel Appointment'
        }
        variant={statusAction?.status === 'completed' ? 'primary' : 'danger'}
        loading={updatingStatus}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => {
          if (!updatingStatus) setStatusAction(null);
        }}
      />
    </div>
  );
}
