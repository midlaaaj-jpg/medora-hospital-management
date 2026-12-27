import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Eye,
  Mail,
  Pencil,
  Phone,
  RefreshCw,
  Search,
  UserX,
  Users,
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
import {
  deactivatePatient,
  listPatients,
  updatePatient,
} from '../../api/patientsApi';
import { parseApiError } from '../../utils/errors';
import {
  BLOOD_GROUP_OPTIONS,
  GENDER_OPTIONS,
  formatDate,
  getTodayIso,
  getUserDisplayName,
} from '../../utils/format';

const GENDER_FILTER_OPTIONS = [
  { value: '', label: 'All genders' },
  ...GENDER_OPTIONS,
];

const BLOOD_GROUP_FILTER_OPTIONS = [
  { value: '', label: 'All blood groups' },
  ...BLOOD_GROUP_OPTIONS,
];

const ACCOUNT_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All accounts' },
  { value: 'true', label: 'Active only' },
  { value: 'false', label: 'Inactive only' },
];

const PAGE_SIZE = 10;

function formatGender(value) {
  if (!value) return '—';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function PatientsPage() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ variant: 'success', message: '' });
  const [refreshTick, setRefreshTick] = useState(0);

  // Real backend filters
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [bloodGroupFilter, setBloodGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  // Details Modal
  const [selectedPatient, setSelectedPatient] = useState(null);

  // Edit Modal
  const [editingPatient, setEditingPatient] = useState(null);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    date_of_birth: '',
    gender: '',
    contact: '',
    blood_group: 'unknown',
    address: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Deactivate Confirmation
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivating, setDeactivating] = useState(false);

  const todayIso = getTodayIso();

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
    listPatients({
      search: searchQuery,
      gender: genderFilter,
      blood_group: bloodGroupFilter,
      is_active: statusFilter,
    })
      .then((response) => {
        if (active) {
          setPatients(Array.isArray(response?.data) ? response.data : []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(parseApiError(err, 'Failed to load patients.').message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchQuery, genderFilter, bloodGroupFilter, statusFilter, refreshTick]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return patients.slice(start, start + PAGE_SIZE);
  }, [patients, page]);

  const openEditModal = (patient) => {
    setEditingPatient(patient);
    setForm({
      first_name: patient.user?.first_name || '',
      last_name: patient.user?.last_name || '',
      email: patient.user?.email || '',
      date_of_birth: patient.date_of_birth || '',
      gender: patient.gender || '',
      contact: patient.contact || '',
      blood_group: patient.blood_group || 'unknown',
      address: patient.address || '',
    });
    setFieldErrors({});
    setFormError('');
  };

  const closeEditModal = () => {
    if (saving) return;
    setEditingPatient(null);
    setFieldErrors({});
    setFormError('');
  };

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name] || fieldErrors[`user.${name}`]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        delete next[`user.${name}`];
        return next;
      });
    }
  };

  const getFieldError = (name) =>
    fieldErrors[name] || fieldErrors[`user.${name}`] || '';

  const validate = () => {
    const errors = {};
    if (!form.first_name.trim()) {
      errors['user.first_name'] = 'First name is required.';
    }
    if (!form.last_name.trim()) {
      errors['user.last_name'] = 'Last name is required.';
    }
    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      errors['user.email'] = 'Please enter a valid email address.';
    }
    if (!form.date_of_birth) {
      errors.date_of_birth = 'Date of birth is required.';
    } else if (form.date_of_birth > todayIso) {
      errors.date_of_birth = 'Date of birth cannot be in the future.';
    }
    if (!form.gender) {
      errors.gender = 'Please select a gender.';
    }
    const cleanContact = form.contact.trim();
    if (!cleanContact) {
      errors.contact = 'Contact number is required.';
    } else if (!/^[0-9]{10}$/.test(cleanContact)) {
      errors.contact = 'Contact number must contain exactly 10 digits.';
    }
    if (!form.address.trim()) {
      errors.address = 'Address is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitEdit = async (event) => {
    event.preventDefault();
    if (!editingPatient) return;
    setFormError('');
    if (!validate()) return;

    const payload = {
      user: {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
      },
      date_of_birth: form.date_of_birth,
      gender: form.gender,
      contact: form.contact.trim(),
      blood_group: form.blood_group || 'unknown',
      address: form.address.trim(),
    };

    setSaving(true);
    try {
      await updatePatient(editingPatient.id, payload);
      setNotice({
        variant: 'success',
        message: `Patient ${editingPatient.patient_id} updated successfully.`,
      });
      setEditingPatient(null);
      reload();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to update patient profile.');
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    setDeactivating(true);
    setNotice({ variant: 'success', message: '' });
    try {
      await deactivatePatient(deactivateTarget.id);
      setNotice({
        variant: 'success',
        message: `Patient ${deactivateTarget.patient_id} (${getUserDisplayName(
          deactivateTarget.user
        )}) has been deactivated and their active sessions were revoked.`,
      });
      if (selectedPatient?.id === deactivateTarget.id) {
        setSelectedPatient(null);
      }
      setDeactivateTarget(null);
      reload();
    } catch (err) {
      setNotice({
        variant: 'error',
        message: parseApiError(err, 'Failed to deactivate patient account.').message,
      });
      setDeactivateTarget(null);
    } finally {
      setDeactivating(false);
    }
  };

  const columns = [
    {
      key: 'patient_id',
      label: 'Patient ID',
      render: (row) => (
        <span className="font-mono text-xs font-medium text-[#28636C] dark:text-[#80C5CD]">
          {row.patient_id}
        </span>
      ),
    },
    {
      key: 'full_name',
      label: 'Full Name',
      render: (row) => (
        <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
          {getUserDisplayName(row.user)}
        </p>
      ),
    },
    {
      key: 'age',
      label: 'Age',
      render: (row) => (
        <span className="text-[#71717A] dark:text-[#94A3B8]">
          {row.age ?? '—'}
        </span>
      ),
    },
    {
      key: 'gender',
      label: 'Gender',
      render: (row) => (
        <span className="text-[#71717A] dark:text-[#94A3B8]">
          {formatGender(row.gender)}
        </span>
      ),
    },
    {
      key: 'contact',
      label: 'Contact',
      render: (row) => (
        <span className="whitespace-nowrap text-[#222222] dark:text-[#F1F5F9]">
          {row.contact || '—'}
        </span>
      ),
    },
    {
      key: 'blood_group',
      label: 'Blood Group',
      render: (row) => (
        <span className="inline-flex rounded-md border border-[#E5E7EB] bg-[#F4F4F5] px-2 py-0.5 text-xs font-medium text-[#222222] dark:border-[#30434D] dark:bg-[#263640] dark:text-[#F1F5F9]">
          {row.blood_group === 'unknown' ? 'Unknown' : row.blood_group || '—'}
        </span>
      ),
    },
    {
      key: 'is_active',
      label: 'Account Status',
      render: (row) => (
        <StatusBadge status={row.is_active ? 'active' : 'inactive'} />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setSelectedPatient(row)}
            title="View details"
            aria-label={`View ${getUserDisplayName(row.user)}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
          >
            <Eye className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit patient"
            aria-label={`Edit ${getUserDisplayName(row.user)}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
          >
            <Pencil className="h-4 w-4" strokeWidth={1.8} />
          </button>
          {row.is_active && (
            <button
              type="button"
              onClick={() => setDeactivateTarget(row)}
              title="Deactivate patient account"
              aria-label={`Deactivate ${getUserDisplayName(row.user)}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-rose-50 hover:text-rose-700 dark:text-[#94A3B8] dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
            >
              <UserX className="h-4 w-4" strokeWidth={1.8} />
            </button>
          )}
        </div>
      ),
    },
  ];

  const hasActiveFilters = Boolean(
    searchQuery || genderFilter || bloodGroupFilter || statusFilter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patients"
        subtitle="View, filter, update, and deactivate patient accounts."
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
        <div className="grid grid-cols-1 gap-3 border-b border-[#E5E7EB] p-4 sm:grid-cols-2 xl:grid-cols-[1fr_160px_170px_160px_auto] xl:items-center dark:border-[#30434D]">
          <Input
            name="search_patient"
            placeholder="Search name, patient ID, or contact..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            leftIcon={Search}
            aria-label="Search patients"
          />

          <Select
            name="gender_filter"
            value={genderFilter}
            onChange={(e) => {
              setGenderFilter(e.target.value);
              setPage(1);
            }}
            options={GENDER_FILTER_OPTIONS}
            aria-label="Filter by gender"
          />

          <Select
            name="blood_group_filter"
            value={bloodGroupFilter}
            onChange={(e) => {
              setBloodGroupFilter(e.target.value);
              setPage(1);
            }}
            options={BLOOD_GROUP_FILTER_OPTIONS}
            aria-label="Filter by blood group"
          />

          <Select
            name="account_status_filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={ACCOUNT_STATUS_FILTER_OPTIONS}
            aria-label="Filter by account status"
          />

          <span className="hidden text-right text-xs font-medium text-[#71717A] xl:block dark:text-[#94A3B8]">
            {patients.length} {patients.length === 1 ? 'patient' : 'patients'}
          </span>
        </div>

        <DataTable
          columns={columns}
          data={paginated}
          keyField="id"
          loading={loading}
          emptyIcon={Users}
          emptyTitle={
            hasActiveFilters ? 'No matching patients' : 'No patients found'
          }
          emptyDescription={
            hasActiveFilters
              ? 'Try adjusting your search query or filters.'
              : 'Registered patient accounts will appear here.'
          }
        />

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={patients.length}
          onPageChange={setPage}
        />
      </Card>

      {/* Patient Details Modal */}
      <Modal
        open={Boolean(selectedPatient)}
        size="lg"
        title={
          selectedPatient
            ? getUserDisplayName(selectedPatient.user)
            : 'Patient Details'
        }
        subtitle={
          selectedPatient ? `Patient ID: ${selectedPatient.patient_id}` : ''
        }
        onClose={() => setSelectedPatient(null)}
        footer={
          selectedPatient && (
            <>
              {selectedPatient.is_active && (
                <Button
                  variant="danger"
                  size="sm"
                  leftIcon={UserX}
                  onClick={() => setDeactivateTarget(selectedPatient)}
                >
                  Deactivate Account
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                leftIcon={Pencil}
                onClick={() => {
                  const patient = selectedPatient;
                  setSelectedPatient(null);
                  openEditModal(patient);
                }}
              >
                Edit Patient
              </Button>
              <Button size="sm" onClick={() => setSelectedPatient(null)}>
                Close
              </Button>
            </>
          )
        }
      >
        {selectedPatient && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F7FAFA] p-4 sm:grid-cols-2 dark:border-[#30434D] dark:bg-[#142129]">
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Patient ID
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#28636C] dark:text-[#80C5CD]">
                  {selectedPatient.patient_id}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Account Status
                </p>
                <div className="mt-1">
                  <StatusBadge
                    status={selectedPatient.is_active ? 'active' : 'inactive'}
                  />
                </div>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Username
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  @{selectedPatient.user?.username || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Email
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {selectedPatient.user?.email || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Date of Birth
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {formatDate(selectedPatient.date_of_birth)}{' '}
                  {selectedPatient.age !== undefined
                    ? `(${selectedPatient.age} yrs)`
                    : ''}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Gender &amp; Blood Group
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {formatGender(selectedPatient.gender)} ·{' '}
                  {selectedPatient.blood_group === 'unknown'
                    ? 'Unknown'
                    : selectedPatient.blood_group || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Contact Number
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {selectedPatient.contact || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Registered On
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {formatDate(selectedPatient.created_at)}
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#E5E7EB] p-4 dark:border-[#30434D]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Address
                </p>
                <p className="mt-1 text-sm text-[#222222] dark:text-[#F1F5F9]">
                  {selectedPatient.address || '—'}
                </p>
              </div>
              <div className="border-t border-[#E5E7EB] pt-3 dark:border-[#30434D]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Medical History (Read-only)
                </p>
                <p className="mt-1 text-sm text-[#71717A] dark:text-[#94A3B8]">
                  {selectedPatient.medical_history || 'No medical history recorded.'}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Patient Modal */}
      <Modal
        open={Boolean(editingPatient)}
        size="lg"
        title="Edit Patient Information"
        subtitle={
          editingPatient
            ? `${editingPatient.patient_id} · Generated ID, role, and medical history cannot be modified here.`
            : ''
        }
        onClose={closeEditModal}
        disableClose={saving}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={closeEditModal} disabled={saving}>
              Cancel
            </Button>
            <Button
              size="sm"
              type="submit"
              form="patient-edit-form"
              loading={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </>
        }
      >
        <form
          id="patient-edit-form"
          onSubmit={handleSubmitEdit}
          noValidate
          className="space-y-4"
        >
          {formError && <ErrorAlert variant="error" message={formError} />}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Input
              label="First Name"
              name="first_name"
              value={form.first_name}
              onChange={handleFieldChange}
              error={getFieldError('first_name')}
              required
            />
            <Input
              label="Last Name"
              name="last_name"
              value={form.last_name}
              onChange={handleFieldChange}
              error={getFieldError('last_name')}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Input
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleFieldChange}
              leftIcon={Mail}
              error={getFieldError('email')}
            />
            <Input
              label="Contact Number"
              name="contact"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={form.contact}
              onChange={handleFieldChange}
              leftIcon={Phone}
              helperText="Digits only, 10 characters."
              error={getFieldError('contact')}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <Input
              label="Date of Birth"
              name="date_of_birth"
              type="date"
              max={todayIso}
              value={form.date_of_birth}
              onChange={handleFieldChange}
              leftIcon={Calendar}
              error={getFieldError('date_of_birth')}
              required
            />
            <Select
              label="Gender"
              name="gender"
              placeholder="Select gender"
              options={GENDER_OPTIONS}
              value={form.gender}
              onChange={handleFieldChange}
              error={getFieldError('gender')}
              required
            />
            <Select
              label="Blood Group"
              name="blood_group"
              options={BLOOD_GROUP_OPTIONS}
              value={form.blood_group}
              onChange={handleFieldChange}
              error={getFieldError('blood_group')}
            />
          </div>

          <Textarea
            label="Address"
            name="address"
            rows={3}
            value={form.address}
            onChange={handleFieldChange}
            error={getFieldError('address')}
            required
          />
        </form>
      </Modal>

      {/* Soft Deactivation Confirmation */}
      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title={`Deactivate patient ${deactivateTarget?.patient_id}?`}
        description="This performs soft deactivation: the patient's user account will be disabled and their active authentication tokens will be revoked. Historical records are preserved, and reactivation is not supported by the current backend API."
        confirmLabel={deactivating ? 'Deactivating...' : 'Deactivate Account'}
        variant="danger"
        loading={deactivating}
        onConfirm={handleConfirmDeactivate}
        onCancel={() => {
          if (!deactivating) setDeactivateTarget(null);
        }}
      />
    </div>
  );
}
