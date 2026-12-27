import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ClipboardList,
  Eye,
  Lock,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Trash2,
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
import { listConsultations } from '../../api/consultationsApi';
import {
  createPrescription,
  listPrescriptions,
  updatePrescription,
} from '../../api/prescriptionsApi';
import { parseApiError } from '../../utils/errors';
import { formatDateIN } from '../../utils/format';

const PAGE_SIZE = 10;

function createEmptyItem() {
  return {
    medicine_name: '',
    dosage: '',
    frequency: '',
    duration_days: '5',
    instructions: '',
  };
}

export default function DoctorPrescriptionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const createForParam = searchParams.get('createFor');
  const viewParam = searchParams.get('view');

  const [prescriptions, setPrescriptions] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ variant: 'success', message: '' });
  const [refreshTick, setRefreshTick] = useState(0);

  // Filter & pagination
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Form Modal (Create / Edit)
  const [formOpen, setFormOpen] = useState(false);
  const [editingRx, setEditingRx] = useState(null);
  const [consultationId, setConsultationId] = useState('');
  const [generalInstructions, setGeneralInstructions] = useState('');
  const [items, setItems] = useState([createEmptyItem()]);
  const [itemErrors, setItemErrors] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Details modal
  const [selectedRx, setSelectedRx] = useState(null);

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      listPrescriptions(),
      listConsultations().catch(() => ({ data: [] })),
      listAppointments().catch(() => ({ data: [] })),
    ])
      .then(([rxRes, consultRes, apptRes]) => {
        if (!active) return;
        const rxList = Array.isArray(rxRes?.data) ? rxRes.data : [];
        const consultList = Array.isArray(consultRes?.data)
          ? consultRes.data
          : [];
        const apptList = Array.isArray(apptRes?.data) ? apptRes.data : [];

        setPrescriptions(rxList);
        setConsultations(consultList);
        setAppointments(apptList);

        if (viewParam) {
          const match = rxList.find((r) => String(r.id) === String(viewParam));
          if (match) setSelectedRx(match);
        }

        if (createForParam) {
          const existing = rxList.find(
            (r) => String(r.consultation) === String(createForParam)
          );
          if (existing) {
            setSelectedRx(existing);
          } else {
            const targetConsult = consultList.find(
              (c) => String(c.id) === String(createForParam)
            );
            const targetAppt = targetConsult
              ? apptList.find((a) => a.id === targetConsult.appointment)
              : null;
            if (targetConsult && targetAppt?.status === 'confirmed') {
              setEditingRx(null);
              setConsultationId(String(targetConsult.id));
              setGeneralInstructions('');
              setItems([createEmptyItem()]);
              setItemErrors([]);
              setFieldErrors({});
              setFormError('');
              setFormOpen(true);
            }
          }
        }
      })
      .catch((err) => {
        if (active) {
          setError(parseApiError(err, 'Failed to load prescriptions.').message);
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

  const prescribedConsultationIds = useMemo(
    () => new Set(prescriptions.map((r) => r.consultation)),
    [prescriptions]
  );

  // Eligible consultations whose appointment is still confirmed and have no prescription
  const eligibleConsultations = useMemo(
    () =>
      consultations.filter((c) => {
        if (prescribedConsultationIds.has(c.id)) return false;
        const appt = appointmentById.get(c.appointment);
        return appt?.status === 'confirmed';
      }),
    [consultations, prescribedConsultationIds, appointmentById]
  );

  const eligibleConsultationOptions = useMemo(
    () =>
      eligibleConsultations.map((c) => ({
        value: String(c.id),
        label: `${c.patient_name} (${c.patient_code}) — ${formatDateIN(
          c.appointment_date
        )} · ${c.diagnosis?.slice(0, 32) || 'Consultation'}`,
      })),
    [eligibleConsultations]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return prescriptions.filter((rx) => {
      if (!query) return true;
      const medMatch = (rx.items || []).some((m) =>
        m.medicine_name?.toLowerCase().includes(query)
      );
      return (
        rx.patient_name?.toLowerCase().includes(query) ||
        rx.patient_code?.toLowerCase().includes(query) ||
        medMatch
      );
    });
  }, [prescriptions, search]);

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
    setEditingRx(null);
    setConsultationId('');
    setGeneralInstructions('');
    setItems([createEmptyItem()]);
    setItemErrors([]);
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (rx) => {
    setEditingRx(rx);
    setConsultationId(String(rx.consultation));
    setGeneralInstructions(rx.instructions || '');
    setItems(
      Array.isArray(rx.items) && rx.items.length > 0
        ? rx.items.map((item) => ({
            medicine_name: item.medicine_name || '',
            dosage: item.dosage || '',
            frequency: item.frequency || '',
            duration_days: String(item.duration_days ?? 1),
            instructions: item.instructions || '',
          }))
        : [createEmptyItem()]
    );
    setItemErrors([]);
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingRx(null);
    setFieldErrors({});
    setItemErrors([]);
    setFormError('');
    clearUrlParams();
  };

  const closeDetailsModal = () => {
    setSelectedRx(null);
    clearUrlParams();
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
    setItemErrors((prev) => {
      const next = [...prev];
      if (next[index]) {
        next[index] = { ...next[index], [field]: '' };
      }
      return next;
    });
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  const handleRemoveItem = (index) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
    setItemErrors((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validate = () => {
    const errors = {};
    const perItemErrors = items.map(() => ({}));
    let hasItemError = false;

    if (!editingRx && !consultationId) {
      errors.consultation = 'Please select an eligible consultation.';
    }

    if (items.length === 0) {
      errors.items = 'At least one medicine item is required.';
    }

    items.forEach((item, index) => {
      if (!item.medicine_name.trim()) {
        perItemErrors[index].medicine_name = 'Medicine name is required.';
        hasItemError = true;
      }
      if (!item.dosage.trim()) {
        perItemErrors[index].dosage = 'Dosage is required.';
        hasItemError = true;
      }
      if (!item.frequency.trim()) {
        perItemErrors[index].frequency = 'Frequency is required.';
        hasItemError = true;
      }
      const duration = Number(item.duration_days);
      if (
        !item.duration_days ||
        Number.isNaN(duration) ||
        !Number.isInteger(duration) ||
        duration < 1
      ) {
        perItemErrors[index].duration_days =
          'Duration must be a positive whole number of days.';
        hasItemError = true;
      }
    });

    setFieldErrors(errors);
    setItemErrors(perItemErrors);
    return Object.keys(errors).length === 0 && !hasItemError;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    // Submit the complete intended items array (backend replaces all items on PATCH)
    const normalizedItems = items.map((item) => ({
      medicine_name: item.medicine_name.trim(),
      dosage: item.dosage.trim(),
      frequency: item.frequency.trim(),
      duration_days: Number(item.duration_days),
      instructions: item.instructions.trim(),
    }));

    setSaving(true);
    try {
      if (editingRx) {
        await updatePrescription(editingRx.id, {
          instructions: generalInstructions.trim(),
          items: normalizedItems,
        });
        setNotice({
          variant: 'success',
          message: `Prescription for ${editingRx.patient_name} updated successfully.`,
        });
      } else {
        const res = await createPrescription({
          consultation: Number(consultationId),
          instructions: generalInstructions.trim(),
          items: normalizedItems,
        });
        const created = res?.data;
        setNotice({
          variant: 'success',
          message:
            'Prescription created successfully. Complete the appointment manually when you are ready to finalize the visit.',
        });
        if (created) setSelectedRx(created);
      }
      setFormOpen(false);
      setEditingRx(null);
      clearUrlParams();
      reload();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to save prescription.');
      setFieldErrors(parsed.fieldErrors);
      setFormError(
        parsed.status === 409
          ? parsed.message || 'A prescription already exists for this consultation.'
          : parsed.message
      );
    } finally {
      setSaving(false);
    }
  };

  const getAppointmentForRx = (rx) => appointmentById.get(rx.appointment_id);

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
      key: 'items',
      label: 'Medicines',
      render: (row) => {
        const list = Array.isArray(row.items) ? row.items : [];
        const summary = list
          .slice(0, 2)
          .map((m) => m.medicine_name)
          .filter(Boolean)
          .join(', ');
        return (
          <div>
            <p className="text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
              {list.length} {list.length === 1 ? 'medicine' : 'medicines'}
            </p>
            {summary && (
              <p className="max-w-[240px] truncate text-xs text-[#71717A] dark:text-[#94A3B8]">
                {summary}
                {list.length > 2 ? ` +${list.length - 2} more` : ''}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'created_at',
      label: 'Issued',
      render: (row) => (
        <span className="whitespace-nowrap text-[#71717A] dark:text-[#94A3B8]">
          {formatDateIN(row.created_at)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Visit Status',
      render: (row) => {
        const appt = getAppointmentForRx(row);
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
        const appt = getAppointmentForRx(row);
        const canEdit = appt?.status === 'confirmed';
        return (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => setSelectedRx(row)}
              title="View prescription details"
              aria-label={`View prescription for ${row.patient_name}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
            >
              <Eye className="h-4 w-4" strokeWidth={1.8} />
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => openEditModal(row)}
                title="Edit prescription"
                aria-label={`Edit prescription for ${row.patient_name}`}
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

  const selectedAppt = selectedRx ? getAppointmentForRx(selectedRx) : null;
  const canEditSelected = selectedAppt?.status === 'confirmed';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prescriptions"
        subtitle="Create and manage prescriptions with multiple medication items for confirmed visits."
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
              New Prescription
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
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#30434D]">
          <div className="w-full sm:max-w-sm">
            <Input
              name="search_prescription"
              placeholder="Search patient name, code, or medicine..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={Search}
              aria-label="Search prescriptions"
            />
          </div>
          <span className="text-xs font-medium text-[#71717A] dark:text-[#94A3B8]">
            {filtered.length}{' '}
            {filtered.length === 1 ? 'prescription' : 'prescriptions'}
          </span>
        </div>

        <DataTable
          columns={columns}
          data={paginated}
          keyField="id"
          loading={loading}
          emptyIcon={Pill}
          emptyTitle={
            search
              ? 'No matching prescriptions'
              : 'No prescriptions created yet'
          }
          emptyDescription={
            search
              ? 'Try adjusting your search query.'
              : 'Create a prescription linked to a consultation for a confirmed appointment.'
          }
        />

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={filtered.length}
          onPageChange={setPage}
        />
      </Card>

      {/* Create / Edit Prescription Modal */}
      <Modal
        open={formOpen}
        size="xl"
        title={editingRx ? 'Edit Prescription' : 'Create Prescription'}
        subtitle={
          editingRx
            ? `${editingRx.patient_name} (${editingRx.patient_code}) · Updating replaces the complete medicine list.`
            : 'Prescriptions are optional and editable until the appointment is marked completed.'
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
              form="prescription-form"
              loading={saving}
            >
              {saving
                ? 'Saving...'
                : editingRx
                  ? 'Save Changes'
                  : 'Create Prescription'}
            </Button>
          </>
        }
      >
        <form
          id="prescription-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5"
        >
          {formError && <ErrorAlert variant="error" message={formError} />}

          {!editingRx && (
            <>
              {eligibleConsultationOptions.length === 0 ? (
                <ErrorAlert
                  variant="info"
                  message="No eligible consultations without a prescription are available. Create a consultation for a confirmed appointment first."
                />
              ) : (
                <Select
                  label="Consultation"
                  name="consultation"
                  placeholder="Select an eligible consultation"
                  options={eligibleConsultationOptions}
                  value={consultationId}
                  onChange={(e) => {
                    setConsultationId(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, consultation: '' }));
                  }}
                  error={fieldErrors.consultation}
                  required
                />
              )}
            </>
          )}

          {/* Medicines List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                Medicines ({items.length})
              </h4>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={Plus}
                onClick={handleAddItem}
              >
                Add Medicine
              </Button>
            </div>

            {fieldErrors.items && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {fieldErrors.items}
              </p>
            )}

            <div className="space-y-3">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-[#E5E7EB] bg-[#F7FAFA] p-4 space-y-3 dark:border-[#30434D] dark:bg-[#142129]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-semibold text-[#28636C] dark:text-[#80C5CD]">
                      Medicine #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(index)}
                      disabled={items.length <= 1}
                      title={
                        items.length <= 1
                          ? 'At least one medicine is required'
                          : 'Remove medicine'
                      }
                      aria-label={`Remove medicine ${index + 1}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-rose-300 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Input
                      label="Medicine Name"
                      name={`medicine_name_${index}`}
                      placeholder="e.g. Paracetamol 500mg"
                      value={item.medicine_name}
                      onChange={(e) =>
                        handleItemChange(index, 'medicine_name', e.target.value)
                      }
                      error={itemErrors[index]?.medicine_name}
                      required
                    />
                    <Input
                      label="Dosage"
                      name={`dosage_${index}`}
                      placeholder="e.g. 1 tablet"
                      value={item.dosage}
                      onChange={(e) =>
                        handleItemChange(index, 'dosage', e.target.value)
                      }
                      error={itemErrors[index]?.dosage}
                      required
                    />
                    <Input
                      label="Frequency"
                      name={`frequency_${index}`}
                      placeholder="e.g. Twice daily"
                      value={item.frequency}
                      onChange={(e) =>
                        handleItemChange(index, 'frequency', e.target.value)
                      }
                      error={itemErrors[index]?.frequency}
                      required
                    />
                    <Input
                      label="Duration (days)"
                      name={`duration_days_${index}`}
                      type="number"
                      min={1}
                      step={1}
                      value={item.duration_days}
                      onChange={(e) =>
                        handleItemChange(index, 'duration_days', e.target.value)
                      }
                      error={itemErrors[index]?.duration_days}
                      required
                    />
                  </div>

                  <Input
                    label="Medicine Instructions (Optional)"
                    name={`item_instructions_${index}`}
                    placeholder="e.g. Take after meals"
                    value={item.instructions}
                    onChange={(e) =>
                      handleItemChange(index, 'instructions', e.target.value)
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <Textarea
            label="General Prescription Instructions (Optional)"
            name="general_instructions"
            rows={2}
            placeholder="General medication guidance or precautions"
            value={generalInstructions}
            onChange={(e) => setGeneralInstructions(e.target.value)}
            error={fieldErrors.instructions}
          />
        </form>
      </Modal>

      {/* Prescription Details Modal */}
      <Modal
        open={Boolean(selectedRx)}
        size="lg"
        title={
          selectedRx
            ? `Prescription — ${selectedRx.patient_name}`
            : 'Prescription Details'
        }
        subtitle={
          selectedRx
            ? `${selectedRx.patient_code} · Issued ${formatDateIN(
                selectedRx.created_at
              )}`
            : ''
        }
        onClose={closeDetailsModal}
        footer={
          selectedRx && (
            <>
              <Link to={`/doctor/consultations?view=${selectedRx.consultation}`}>
                <Button variant="outline" size="sm" leftIcon={ClipboardList}>
                  View Consultation
                </Button>
              </Link>
              {canEditSelected && (
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={Pencil}
                  onClick={() => {
                    const rx = selectedRx;
                    setSelectedRx(null);
                    openEditModal(rx);
                  }}
                >
                  Edit Prescription
                </Button>
              )}
              <Button size="sm" onClick={closeDetailsModal}>
                Close
              </Button>
            </>
          )
        }
      >
        {selectedRx && (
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

            {selectedRx.instructions && (
              <div className="rounded-xl border border-[#E5E7EB] p-4 dark:border-[#30434D]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  General Instructions
                </p>
                <p className="mt-1 text-sm whitespace-pre-wrap text-[#222222] dark:text-[#F1F5F9]">
                  {selectedRx.instructions}
                </p>
              </div>
            )}

            <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] dark:border-[#30434D]">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F7FAFA] dark:border-[#30434D] dark:bg-[#142129]">
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                      Medicine
                    </th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                      Dosage
                    </th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                      Frequency
                    </th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                      Duration
                    </th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                      Instructions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#30434D]">
                  {(selectedRx.items || []).map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-medium text-[#222222] dark:text-[#F1F5F9]">
                        {item.medicine_name}
                      </td>
                      <td className="px-4 py-3 text-[#71717A] dark:text-[#94A3B8]">
                        {item.dosage}
                      </td>
                      <td className="px-4 py-3 text-[#71717A] dark:text-[#94A3B8]">
                        {item.frequency}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#71717A] dark:text-[#94A3B8]">
                        {item.duration_days}{' '}
                        {item.duration_days === 1 ? 'day' : 'days'}
                      </td>
                      <td className="px-4 py-3 text-[#71717A] dark:text-[#94A3B8]">
                        {item.instructions || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {canEditSelected && (
              <Link
                to={`/doctor/appointments?appointment=${selectedRx.appointment_id}`}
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
