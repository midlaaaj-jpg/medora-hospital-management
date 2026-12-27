import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  Eye,
  Pencil,
  Phone,
  RefreshCw,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Textarea from '../../components/common/Textarea';
import DataTable from '../../components/common/DataTable';
import ErrorAlert from '../../components/common/ErrorAlert';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import { listPatients, updatePatient } from '../../api/patientsApi';
import { parseApiError } from '../../utils/errors';
import {
  BLOOD_GROUP_OPTIONS,
  GENDER_OPTIONS,
  formatDateIN,
  getTodayIso,
} from '../../utils/format';

const GENDER_FILTER_OPTIONS = [
  { value: '', label: 'All genders' },
  ...GENDER_OPTIONS,
];

const BLOOD_GROUP_FILTER_OPTIONS = [
  { value: '', label: 'All blood groups' },
  ...BLOOD_GROUP_OPTIONS,
];

const PAGE_SIZE = 10;

function formatGender(value) {
  if (!value) return '—';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function ReceptionistPatientsPage() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ variant: 'success', message: '' });
  const [refreshTick, setRefreshTick] = useState(0);

  // Real backend filters (only active patients are returned for receptionist)
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [bloodGroupFilter, setBloodGroupFilter] = useState('');
  const [page, setPage] = useState(1);

  // Details modal
  const [selectedPatient, setSelectedPatient] = useState(null);

  // Safe Edit modal (omits nested user fields because receptionist API does not return them)
  const [editingPatient, setEditingPatient] = useState(null);
  const [form, setForm] = useState({
    date_of_birth: '',
    gender: '',
    contact: '',
    blood_group: 'unknown',
    address: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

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
  }, [searchQuery, genderFilter, bloodGroupFilter, refreshTick]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return patients.slice(start, start + PAGE_SIZE);
  }, [patients, page]);

  const openEditModal = (patient) => {
    setEditingPatient(patient);
    setForm({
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
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const errors = {};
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

    // Intentionally omit `user` so existing first_name, last_name, and email are never overwritten
    const payload = {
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
      const parsed = parseApiError(err, 'Failed to update patient details.');
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    } finally {
      setSaving(false);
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
          {row.full_name || '—'}
        </p>
      ),
    },
    {
      key: 'demographics',
      label: 'Age / Gender',
      render: (row) => (
        <span className="whitespace-nowrap text-[#71717A] dark:text-[#94A3B8]">
          {row.age ?? '—'} · {formatGender(row.gender)}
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
      key: 'created_at',
      label: 'Registered',
      render: (row) => (
        <span className="whitespace-nowrap text-[#71717A] dark:text-[#94A3B8]">
          {formatDateIN(row.created_at)}
        </span>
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
            title="View patient details"
            aria-label={`View ${row.full_name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
          >
            <Eye className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit patient details"
            aria-label={`Edit ${row.full_name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
          >
            <Pencil className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <Link
            to={`/receptionist/appointments?tab=book&patient=${row.id}`}
            title="Book appointment"
            aria-label={`Book appointment for ${row.full_name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4295A1] hover:bg-[#DBEFED] dark:text-[#80C5CD] dark:hover:bg-[#263640]"
          >
            <CalendarPlus className="h-4 w-4" strokeWidth={1.8} />
          </Link>
        </div>
      ),
    },
  ];

  const hasFilters = Boolean(searchQuery || genderFilter || bloodGroupFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patient List"
        subtitle="Browse active patient records, update demographic details, and initiate appointment bookings."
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
            <Link to="/receptionist/patient-registration">
              <Button size="sm" leftIcon={UserPlus}>
                Register Patient
              </Button>
            </Link>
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
        <div className="grid grid-cols-1 gap-3 border-b border-[#E5E7EB] p-4 sm:grid-cols-2 lg:grid-cols-[1fr_170px_180px_auto] lg:items-center dark:border-[#30434D]">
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
          <span className="hidden text-right text-xs font-medium text-[#71717A] lg:block dark:text-[#94A3B8]">
            {patients.length} {patients.length === 1 ? 'patient' : 'patients'}
          </span>
        </div>

        <DataTable
          columns={columns}
          data={paginated}
          keyField="id"
          loading={loading}
          emptyIcon={Users}
          emptyTitle={hasFilters ? 'No matching patients' : 'No active patients found'}
          emptyDescription={
            hasFilters
              ? 'Try adjusting your search or filter selections.'
              : 'Register a new patient to get started.'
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
        size="md"
        title={selectedPatient?.full_name || 'Patient Details'}
        subtitle={
          selectedPatient ? `Patient ID: ${selectedPatient.patient_id}` : ''
        }
        onClose={() => setSelectedPatient(null)}
        footer={
          selectedPatient && (
            <>
              <Link
                to={`/receptionist/appointments?tab=book&patient=${selectedPatient.id}`}
              >
                <Button size="sm" leftIcon={CalendarPlus}>
                  Book Appointment
                </Button>
              </Link>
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
                Edit Details
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelectedPatient(null)}>
                Close
              </Button>
            </>
          )
        }
      >
        {selectedPatient && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F7FAFA] p-4 dark:border-[#30434D] dark:bg-[#142129]">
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
                  Blood Group
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {selectedPatient.blood_group === 'unknown'
                    ? 'Unknown'
                    : selectedPatient.blood_group || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Date of Birth
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {formatDateIN(selectedPatient.date_of_birth)}{' '}
                  {selectedPatient.age !== undefined
                    ? `(${selectedPatient.age} yrs)`
                    : ''}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Gender
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {formatGender(selectedPatient.gender)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Contact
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
                  {formatDateIN(selectedPatient.created_at)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] p-4 dark:border-[#30434D]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                Address
              </p>
              <p className="mt-1 text-sm text-[#222222] dark:text-[#F1F5F9]">
                {selectedPatient.address || '—'}
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Safe Edit Modal (profile fields only) */}
      <Modal
        open={Boolean(editingPatient)}
        size="md"
        title="Edit Patient Details"
        subtitle={
          editingPatient
            ? `${editingPatient.full_name} (${editingPatient.patient_id})`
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
              form="receptionist-patient-edit-form"
              loading={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </>
        }
      >
        <form
          id="receptionist-patient-edit-form"
          onSubmit={handleSubmitEdit}
          noValidate
          className="space-y-4"
        >
          {formError && <ErrorAlert variant="error" message={formError} />}

          <ErrorAlert
            variant="info"
            message="Name and email are not returned in the receptionist patient view and are left unchanged so existing account details are preserved safely."
          />

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Input
              label="Date of Birth"
              name="date_of_birth"
              type="date"
              max={todayIso}
              value={form.date_of_birth}
              onChange={handleFieldChange}
              leftIcon={Calendar}
              error={fieldErrors.date_of_birth}
              required
            />
            <Select
              label="Gender"
              name="gender"
              placeholder="Select gender"
              options={GENDER_OPTIONS}
              value={form.gender}
              onChange={handleFieldChange}
              error={fieldErrors.gender}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
              error={fieldErrors.contact}
              required
            />
            <Select
              label="Blood Group"
              name="blood_group"
              options={BLOOD_GROUP_OPTIONS}
              value={form.blood_group}
              onChange={handleFieldChange}
              error={fieldErrors.blood_group}
            />
          </div>

          <Textarea
            label="Address"
            name="address"
            rows={3}
            value={form.address}
            onChange={handleFieldChange}
            error={fieldErrors.address}
            required
          />
        </form>
      </Modal>
    </div>
  );
}
