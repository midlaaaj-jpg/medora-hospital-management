import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  ClipboardList,
  Eye,
  Lock,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  Search,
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
import Pagination from '../../components/common/Pagination';
import { listAppointments } from '../../api/appointmentsApi';
import {
  createConsultation,
  listConsultations,
  updateConsultation,
} from '../../api/consultationsApi';
import { listPrescriptions } from '../../api/prescriptionsApi';
import { parseApiError } from '../../utils/errors';
import {
  formatDateIN,
  formatTimeIN,
  getTodayIso,
  isAppointmentTimeArrived,
} from '../../utils/format';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All appointment statuses' },
  { value: 'confirmed', label: 'Editable (Confirmed)' },
  { value: 'completed', label: 'Read-only (Completed)' },
];

const INITIAL_FORM = {
  appointment: '',
  symptoms: '',
  diagnosis: '',
  treatment_plan: '',
  notes: '',
  follow_up_date: '',
};

const PAGE_SIZE = 10;

export default function DoctorConsultationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const createForParam = searchParams.get('createFor');
  const viewParam = searchParams.get('view');

  const [consultations, setConsultations] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ variant: 'success', message: '' });
  const [refreshTick, setRefreshTick] = useState(0);

  // Filters & pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  // Form modal (create / edit)
  const [formOpen, setFormOpen] = useState(false);
  const [editingConsultation, setEditingConsultation] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Details modal
  const [selectedConsultation, setSelectedConsultation] = useState(null);

  const todayIso = getTodayIso();

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      listConsultations(),
      listAppointments().catch(() => ({ data: [] })),
      listPrescriptions().catch(() => ({ data: [] })),
    ])
      .then(([consultRes, apptRes, rxRes]) => {
        if (!active) return;
        const consultList = Array.isArray(consultRes?.data)
          ? consultRes.data
          : [];
        const apptList = Array.isArray(apptRes?.data) ? apptRes.data : [];
        const rxList = Array.isArray(rxRes?.data) ? rxRes.data : [];

        setConsultations(consultList);
        setAppointments(apptList);
        setPrescriptions(rxList);

        if (viewParam) {
          const match = consultList.find(
            (c) => String(c.id) === String(viewParam)
          );
          if (match) setSelectedConsultation(match);
        }

        if (createForParam) {
          const alreadyExists = consultList.some(
            (c) => String(c.appointment) === String(createForParam)
          );
          const targetAppt = apptList.find(
            (a) => String(a.id) === String(createForParam)
          );
          if (targetAppt && !alreadyExists && targetAppt.status === 'confirmed') {
            setEditingConsultation(null);
            setForm({
              ...INITIAL_FORM,
              appointment: String(targetAppt.id),
            });
            setFieldErrors({});
            setFormError('');
            setFormOpen(true);
          } else if (alreadyExists) {
            const existing = consultList.find(
              (c) => String(c.appointment) === String(createForParam)
            );
            if (existing) setSelectedConsultation(existing);
          }
        }
      })
      .catch((err) => {
        if (active) {
          setError(parseApiError(err, 'Failed to load consultations.').message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTick, viewParam, createForParam]);

  const appointmentById = useMemo(() => {
    const map = new Map();
    for (const a of appointments) {
      map.set(a.id, a);
    }
    return map;
  }, [appointments]);

  const consultedAppointmentIds = useMemo(
    () => new Set(consultations.map((c) => c.appointment)),
    [consultations]
  );

  const prescriptionByConsultation = useMemo(() => {
    const map = new Map();
    for (const rx of prescriptions) {
      map.set(rx.consultation, rx);
    }
    return map;
  }, [prescriptions]);

  // Eligible confirmed appointments without a consultation whose time has arrived
  const eligibleAppointments = useMemo(
    () =>
      appointments.filter(
        (a) =>
          a.status === 'confirmed' &&
          !consultedAppointmentIds.has(a.id) &&
          isAppointmentTimeArrived(a.appointment_date, a.appointment_time)
      ),
    [appointments, consultedAppointmentIds]
  );

  const eligibleAppointmentOptions = useMemo(
    () =>
      eligibleAppointments.map((a) => ({
        value: String(a.id),
        label: `${a.patient_name} (${a.patient_code}) — ${formatDateIN(
          a.appointment_date
        )} ${formatTimeIN(a.appointment_time)}`,
      })),
    [eligibleAppointments]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return consultations.filter((c) => {
      const appt = appointmentById.get(c.appointment);
      const apptStatus = appt?.status || '';
      const matchesStatus = !statusFilter || apptStatus === statusFilter;
      const matchesQuery =
        !query ||
        c.patient_name?.toLowerCase().includes(query) ||
        c.patient_code?.toLowerCase().includes(query) ||
        c.diagnosis?.toLowerCase().includes(query) ||
        c.symptoms?.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [consultations, appointmentById, search, statusFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const clearUrlParams = () => {
    if (viewParam || createForParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('view');
      next.delete('createFor');
      setSearchParams(next, { replace: true });
    }
  };

  const openCreateModal = () => {
    setEditingConsultation(null);
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (consultation) => {
    setEditingConsultation(consultation);
    setForm({
      appointment: String(consultation.appointment),
      symptoms: consultation.symptoms || '',
      diagnosis: consultation.diagnosis || '',
      treatment_plan: consultation.treatment_plan || '',
      notes: consultation.notes || '',
      follow_up_date: consultation.follow_up_date || '',
    });
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingConsultation(null);
    setFieldErrors({});
    setFormError('');
    clearUrlParams();
  };

  const closeDetailsModal = () => {
    setSelectedConsultation(null);
    clearUrlParams();
  };

  const validate = () => {
    const errors = {};
    if (!editingConsultation && !form.appointment) {
      errors.appointment = 'Please select an eligible confirmed appointment.';
    }
    if (!form.symptoms.trim()) {
      errors.symptoms = 'Symptoms are required.';
    }
    if (!form.diagnosis.trim()) {
      errors.diagnosis = 'Diagnosis is required.';
    }
    if (form.follow_up_date && form.follow_up_date < todayIso) {
      errors.follow_up_date = 'Follow-up date cannot be in the past.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    const commonPayload = {
      symptoms: form.symptoms.trim(),
      diagnosis: form.diagnosis.trim(),
      treatment_plan: form.treatment_plan.trim(),
      notes: form.notes.trim(),
      follow_up_date: form.follow_up_date || null,
    };

    setSaving(true);
    try {
      if (editingConsultation) {
        await updateConsultation(editingConsultation.id, commonPayload);
        setNotice({
          variant: 'success',
          message: `Consultation for ${editingConsultation.patient_name} updated successfully.`,
        });
      } else {
        const res = await createConsultation({
          appointment: Number(form.appointment),
          ...commonPayload,
        });
        const created = res?.data;
        setNotice({
          variant: 'success',
          message:
            'Consultation created successfully. Remember to complete the appointment manually when you are finished (prescription is optional).',
        });
        if (created) {
          setSelectedConsultation(created);
        }
      }
      setFormOpen(false);
      setEditingConsultation(null);
      clearUrlParams();
      reload();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to save consultation.');
      setFieldErrors(parsed.fieldErrors);
      setFormError(
        parsed.status === 409
          ? parsed.message || 'A consultation already exists for this appointment.'
          : parsed.message
      );
    } finally {
      setSaving(false);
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
      key: 'appointment_date',
      label: 'Visit Date',
      render: (row) => (
        <span className="whitespace-nowrap text-[#71717A] dark:text-[#94A3B8]">
          {formatDateIN(row.appointment_date)}
        </span>
      ),
    },
    {
      key: 'diagnosis',
      label: 'Diagnosis',
      render: (row) => (
        <span className="line-clamp-2 max-w-[260px] text-[#222222] dark:text-[#F1F5F9]">
          {row.diagnosis || '—'}
        </span>
      ),
    },
    {
      key: 'prescription',
      label: 'Prescription',
      render: (row) => {
        const rx = prescriptionByConsultation.get(row.id);
        const appt = appointmentById.get(row.appointment);
        if (rx) {
          return (
            <Link
              to={`/doctor/prescriptions?view=${rx.id}`}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <Pill className="h-3 w-3" aria-hidden="true" />
              View Rx
            </Link>
          );
        }
        if (appt?.status === 'confirmed') {
          return (
            <Link
              to={`/doctor/prescriptions?createFor=${row.id}`}
              className="inline-flex items-center gap-1 rounded-full border border-[#CCE5E7] bg-[#DBEFED]/60 px-2.5 py-0.5 text-xs font-medium text-[#28636C] hover:bg-[#DBEFED] dark:border-[#30434D] dark:bg-[#263640] dark:text-[#80C5CD]"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              Add Rx
            </Link>
          );
        }
        return (
          <span className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            None
          </span>
        );
      },
    },
    {
      key: 'status',
      label: 'Visit Status',
      render: (row) => {
        const appt = appointmentById.get(row.appointment);
        if (!appt) {
          return (
            <span className="text-xs text-[#71717A] dark:text-[#94A3B8]">
              —
            </span>
          );
        }
        return (
          <div className="inline-flex items-center gap-1.5">
            <StatusBadge status={appt.status} />
            {appt.status !== 'confirmed' && (
              <Lock
                className="h-3.5 w-3.5 text-[#71717A] dark:text-[#94A3B8]"
                title="Read-only after completion"
                aria-label="Read-only"
              />
            )}
          </div>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => {
        const appt = appointmentById.get(row.appointment);
        const canEdit = appt?.status === 'confirmed';
        return (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => setSelectedConsultation(row)}
              title="View consultation details"
              aria-label={`View consultation for ${row.patient_name}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
            >
              <Eye className="h-4 w-4" strokeWidth={1.8} />
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => openEditModal(row)}
                title="Edit consultation"
                aria-label={`Edit consultation for ${row.patient_name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
              >
                <Pencil className="h-4 w-4" strokeWidth={1.8} />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const selectedAppt = selectedConsultation
    ? appointmentById.get(selectedConsultation.appointment)
    : null;
  const selectedRx = selectedConsultation
    ? prescriptionByConsultation.get(selectedConsultation.id)
    : null;
  const canEditSelected = selectedAppt?.status === 'confirmed';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consultations"
        subtitle="Record clinical notes, diagnoses, and treatment plans for confirmed appointments."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              leftIcon={RefreshCw}
              onClick={reload}
              loading={loading}
            >
              Refresh
            </Button>
            <Button size="sm" leftIcon={Plus} onClick={openCreateModal}>
              New Consultation
            </Button>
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

      {error && (
        <ErrorAlert variant="error" message={error} onRetry={reload} />
      )}

      <Card padding="none" className="overflow-hidden">
        {/* Toolbar */}
        <div className="grid grid-cols-1 gap-3 border-b border-[#E5E7EB] p-4 sm:grid-cols-[1fr_220px_auto] sm:items-center dark:border-[#30434D]">
          <Input
            name="search_consultation"
            placeholder="Search patient, code, symptoms, or diagnosis..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            leftIcon={Search}
            aria-label="Search consultations"
          />

          <Select
            name="status_filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={STATUS_FILTER_OPTIONS}
            aria-label="Filter by visit status"
          />

          <span className="hidden text-right text-xs font-medium text-[#71717A] sm:block dark:text-[#94A3B8]">
            {filtered.length}{' '}
            {filtered.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        <DataTable
          columns={columns}
          data={paginated}
          keyField="id"
          loading={loading}
          emptyIcon={ClipboardList}
          emptyTitle={
            search || statusFilter
              ? 'No matching consultations'
              : 'No consultations recorded yet'
          }
          emptyDescription={
            search || statusFilter
              ? 'Try adjusting your search or filter.'
              : 'Start a consultation from a confirmed appointment once its scheduled time has arrived.'
          }
        />

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={filtered.length}
          onPageChange={setPage}
        />
      </Card>

      {/* Create / Edit Consultation Modal */}
      <Modal
        open={formOpen}
        size="lg"
        title={
          editingConsultation ? 'Edit Consultation' : 'Create Consultation'
        }
        subtitle={
          editingConsultation
            ? `${editingConsultation.patient_name} (${editingConsultation.patient_code}) · Visit ${formatDateIN(
                editingConsultation.appointment_date
              )}`
            : 'Consultations are saved without automatically completing the appointment.'
        }
        onClose={closeFormModal}
        disableClose={saving}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={closeFormModal}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              type="submit"
              form="consultation-form"
              loading={saving}
            >
              {saving
                ? 'Saving...'
                : editingConsultation
                  ? 'Save Changes'
                  : 'Create Consultation'}
            </Button>
          </>
        }
      >
        <form
          id="consultation-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          {formError && <ErrorAlert variant="error" message={formError} />}

          {!editingConsultation && (
            <>
              {eligibleAppointmentOptions.length === 0 ? (
                <ErrorAlert
                  variant="info"
                  message="No eligible confirmed appointments are available for consultation right now. Appointments must be confirmed, have no existing consultation, and reach their scheduled time."
                />
              ) : (
                <Select
                  label="Confirmed Appointment"
                  name="appointment"
                  placeholder="Select an appointment"
                  options={eligibleAppointmentOptions}
                  value={form.appointment}
                  onChange={(e) => {
                    setForm((prev) => ({
                      ...prev,
                      appointment: e.target.value,
                    }));
                    setFieldErrors((prev) => ({ ...prev, appointment: '' }));
                  }}
                  error={fieldErrors.appointment}
                  required
                />
              )}
            </>
          )}

          <Textarea
            label="Symptoms"
            name="symptoms"
            rows={3}
            placeholder="Presenting complaints and symptoms"
            value={form.symptoms}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, symptoms: e.target.value }));
              setFieldErrors((prev) => ({ ...prev, symptoms: '' }));
            }}
            error={fieldErrors.symptoms}
            required
          />

          <Textarea
            label="Diagnosis"
            name="diagnosis"
            rows={3}
            placeholder="Clinical diagnosis"
            value={form.diagnosis}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, diagnosis: e.target.value }));
              setFieldErrors((prev) => ({ ...prev, diagnosis: '' }));
            }}
            error={fieldErrors.diagnosis}
            required
          />

          <Textarea
            label="Treatment Plan"
            name="treatment_plan"
            rows={3}
            placeholder="Recommended therapy, lifestyle advice, or procedures"
            value={form.treatment_plan}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, treatment_plan: e.target.value }))
            }
            error={fieldErrors.treatment_plan}
          />

          <Textarea
            label="Internal Clinical Notes (Not visible to patient)"
            name="notes"
            rows={2}
            placeholder="Private clinical notes retained only for staff/doctor records"
            helperText="These internal notes are excluded from the patient's consultation view."
            value={form.notes}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, notes: e.target.value }))
            }
            error={fieldErrors.notes}
          />

          <div className="sm:max-w-xs">
            <Input
              label="Follow-up Date (Optional)"
              name="follow_up_date"
              type="date"
              min={todayIso}
              leftIcon={Calendar}
              value={form.follow_up_date}
              onChange={(e) => {
                setForm((prev) => ({
                  ...prev,
                  follow_up_date: e.target.value,
                }));
                setFieldErrors((prev) => ({ ...prev, follow_up_date: '' }));
              }}
              error={fieldErrors.follow_up_date}
            />
          </div>
        </form>
      </Modal>

      {/* Consultation Details Modal */}
      <Modal
        open={Boolean(selectedConsultation)}
        size="lg"
        title={
          selectedConsultation
            ? `Consultation — ${selectedConsultation.patient_name}`
            : 'Consultation Details'
        }
        subtitle={
          selectedConsultation
            ? `${selectedConsultation.patient_code} · Visit ${formatDateIN(
                selectedConsultation.appointment_date
              )}`
            : ''
        }
        onClose={closeDetailsModal}
        footer={
          selectedConsultation && (
            <>
              {selectedRx ? (
                <Link to={`/doctor/prescriptions?view=${selectedRx.id}`}>
                  <Button variant="secondary" size="sm" leftIcon={Pill}>
                    View Prescription
                  </Button>
                </Link>
              ) : (
                canEditSelected && (
                  <Link
                    to={`/doctor/prescriptions?createFor=${selectedConsultation.id}`}
                  >
                    <Button variant="secondary" size="sm" leftIcon={Pill}>
                      Add Prescription
                    </Button>
                  </Link>
                )
              )}
              {canEditSelected && (
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={Pencil}
                  onClick={() => {
                    const record = selectedConsultation;
                    setSelectedConsultation(null);
                    openEditModal(record);
                  }}
                >
                  Edit Consultation
                </Button>
              )}
              <Button size="sm" onClick={closeDetailsModal}>
                Close
              </Button>
            </>
          )
        }
      >
        {selectedConsultation && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F7FAFA] px-4 py-3 dark:border-[#30434D] dark:bg-[#142129]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#71717A] dark:text-[#94A3B8]">
                  Appointment Status:
                </span>
                {selectedAppt ? (
                  <StatusBadge status={selectedAppt.status} />
                ) : (
                  <span className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Unknown
                  </span>
                )}
              </div>
              {!canEditSelected && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#71717A] dark:text-[#94A3B8]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Read-only
                </span>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-[#E5E7EB] p-4 dark:border-[#30434D]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Symptoms
                </p>
                <p className="mt-1 text-sm whitespace-pre-wrap text-[#222222] dark:text-[#F1F5F9]">
                  {selectedConsultation.symptoms || '—'}
                </p>
              </div>
              <div className="border-t border-[#E5E7EB] pt-3 dark:border-[#30434D]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Diagnosis
                </p>
                <p className="mt-1 text-sm whitespace-pre-wrap text-[#222222] dark:text-[#F1F5F9]">
                  {selectedConsultation.diagnosis || '—'}
                </p>
              </div>
              <div className="border-t border-[#E5E7EB] pt-3 dark:border-[#30434D]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Treatment Plan
                </p>
                <p className="mt-1 text-sm whitespace-pre-wrap text-[#222222] dark:text-[#F1F5F9]">
                  {selectedConsultation.treatment_plan || '—'}
                </p>
              </div>
              <div className="border-t border-[#E5E7EB] pt-3 dark:border-[#30434D]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Internal Clinical Notes (Not visible to patient)
                </p>
                <p className="mt-1 text-sm whitespace-pre-wrap text-[#71717A] dark:text-[#94A3B8]">
                  {selectedConsultation.notes || 'No internal notes recorded.'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 border-t border-[#E5E7EB] pt-3 dark:border-[#30434D]">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                    Follow-up Date
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#28636C] dark:text-[#80C5CD]">
                    {selectedConsultation.follow_up_date
                      ? formatDateIN(selectedConsultation.follow_up_date)
                      : 'Not scheduled'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                    Recorded On
                  </p>
                  <p className="mt-0.5 text-sm text-[#71717A] dark:text-[#94A3B8]">
                    {formatDateIN(selectedConsultation.created_at)}
                  </p>
                </div>
              </div>
            </div>

            {canEditSelected && (
              <Link
                to={`/doctor/appointments?appointment=${selectedConsultation.appointment}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4295A1] hover:underline dark:text-[#80C5CD]"
              >
                Go to appointment to complete visit →
              </Link>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
