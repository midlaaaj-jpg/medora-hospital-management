import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Eye,
  Lock,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  User,
  UserX,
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
import DoctorAvailabilityPanel from './DoctorAvailabilityPanel';
import {
  deactivateDoctor,
  listDoctors,
  registerDoctor,
  updateDoctor,
} from '../../api/doctorsApi';
import { listDepartments } from '../../api/departmentsApi';
import { parseApiError } from '../../utils/errors';
import {
  formatCurrencyINR,
  formatDate,
  getUserDisplayName,
} from '../../utils/format';

const AVAILABILITY_FILTER_OPTIONS = [
  { value: '', label: 'All availability' },
  { value: 'true', label: 'Available only' },
  { value: 'false', label: 'Unavailable only' },
];

const INITIAL_CREATE_FORM = {
  username: '',
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  department: '',
  specialization: '',
  qualification: '',
  experience: '0',
  contact: '',
  consultation_fee: '',
  is_available: true,
};

const PAGE_SIZE = 10;

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ variant: 'success', message: '' });
  const [refreshTick, setRefreshTick] = useState(0);

  // Real backend query filters
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [page, setPage] = useState(1);

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [form, setForm] = useState(INITIAL_CREATE_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Details + Weekly Availability Modal
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [detailTab, setDetailTab] = useState('profile'); // 'profile' | 'availability'

  // Deactivate Confirmation
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivating, setDeactivating] = useState(false);

  // Debounce backend search input cleanly
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch departments for filter and active department dropdown
  useEffect(() => {
    let active = true;
    listDepartments()
      .then((response) => {
        if (active) {
          setDepartments(Array.isArray(response?.data) ? response.data : []);
        }
      })
      .catch(() => {
        // Keep empty list; doctors table still loads independently
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;
    listDoctors({
      search: searchQuery,
      department: departmentFilter,
      is_available: availabilityFilter,
    })
      .then((response) => {
        if (active) {
          setDoctors(Array.isArray(response?.data) ? response.data : []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(parseApiError(err, 'Failed to load doctors.').message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchQuery, departmentFilter, availabilityFilter, refreshTick]);

  const departmentFilterOptions = useMemo(
    () => [
      { value: '', label: 'All departments' },
      ...departments.map((d) => ({
        value: String(d.id),
        label: d.is_active ? d.name : `${d.name} (Inactive)`,
      })),
    ],
    [departments]
  );

  // Only active departments can be assigned during registration or update
  const activeDepartmentOptions = useMemo(
    () =>
      departments
        .filter((d) => d.is_active)
        .map((d) => ({ value: String(d.id), label: d.name })),
    [departments]
  );

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return doctors.slice(start, start + PAGE_SIZE);
  }, [doctors, page]);

  const handleFieldChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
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

  const openCreateModal = () => {
    setEditingDoctor(null);
    setForm(INITIAL_CREATE_FORM);
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (doctor) => {
    setEditingDoctor(doctor);
    setForm({
      username: doctor.user?.username || '',
      first_name: doctor.user?.first_name || '',
      last_name: doctor.user?.last_name || '',
      email: doctor.user?.email || '',
      password: '',
      department: doctor.department?.id ? String(doctor.department.id) : '',
      specialization: doctor.specialization || '',
      qualification: doctor.qualification || '',
      experience: String(doctor.experience ?? 0),
      contact: doctor.contact || '',
      consultation_fee: String(doctor.consultation_fee ?? ''),
      is_available: Boolean(doctor.is_available),
    });
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingDoctor(null);
    setFieldErrors({});
    setFormError('');
  };

  const openDetails = (doctor, tab = 'profile') => {
    setSelectedDoctor(doctor);
    setDetailTab(tab);
  };

  const validateForm = () => {
    const errors = {};

    if (!editingDoctor) {
      if (!form.username.trim()) {
        errors['user.username'] = 'Username is required.';
      }
      if (!form.password) {
        errors['user.password'] = 'Password is required.';
      } else if (form.password.length < 8) {
        errors['user.password'] = 'Password must be at least 8 characters.';
      }
    }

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

    if (!form.department) {
      errors.department = 'Please select an active department.';
    } else {
      const selectedDept = departments.find(
        (d) => String(d.id) === String(form.department)
      );
      if (selectedDept && !selectedDept.is_active) {
        errors.department = 'Only active departments can be assigned to doctors.';
      }
    }

    if (!form.specialization.trim()) {
      errors.specialization = 'Specialization is required.';
    }
    if (!form.qualification.trim()) {
      errors.qualification = 'Qualification is required.';
    }

    const exp = Number(form.experience);
    if (
      form.experience === '' ||
      Number.isNaN(exp) ||
      !Number.isInteger(exp) ||
      exp < 0
    ) {
      errors.experience = 'Experience must be a non-negative whole number.';
    }

    const cleanContact = form.contact.trim();
    if (!cleanContact) {
      errors.contact = 'Contact number is required.';
    } else if (!/^[0-9]{10}$/.test(cleanContact)) {
      errors.contact = 'Contact number must contain exactly 10 digits.';
    }

    const fee = Number(form.consultation_fee);
    if (form.consultation_fee === '' || Number.isNaN(fee) || fee < 0) {
      errors.consultation_fee = 'Consultation fee must be 0 or greater.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitForm = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validateForm()) return;

    const commonProfile = {
      department: Number(form.department),
      specialization: form.specialization.trim(),
      qualification: form.qualification.trim(),
      experience: Number(form.experience),
      contact: form.contact.trim(),
      consultation_fee: Number(form.consultation_fee).toFixed(2),
      is_available: Boolean(form.is_available),
    };

    setSaving(true);
    try {
      if (editingDoctor) {
        await updateDoctor(editingDoctor.id, {
          user: {
            first_name: form.first_name.trim(),
            last_name: form.last_name.trim(),
            email: form.email.trim(),
          },
          ...commonProfile,
        });
        setNotice({
          variant: 'success',
          message: `Dr. ${form.first_name.trim()} ${form.last_name.trim()} updated successfully.`,
        });
      } else {
        await registerDoctor({
          user: {
            username: form.username.trim(),
            first_name: form.first_name.trim(),
            last_name: form.last_name.trim(),
            email: form.email.trim(),
            password: form.password,
          },
          ...commonProfile,
        });
        setNotice({
          variant: 'success',
          message: `Dr. ${form.first_name.trim()} ${form.last_name.trim()} registered successfully.`,
        });
      }
      setFormOpen(false);
      setEditingDoctor(null);
      reload();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to save doctor profile.');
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
      await deactivateDoctor(deactivateTarget.id);
      setNotice({
        variant: 'success',
        message: `Dr. ${getUserDisplayName(
          deactivateTarget.user
        )} has been deactivated. Their login account is disabled and marked unavailable.`,
      });
      if (selectedDoctor?.id === deactivateTarget.id) {
        setSelectedDoctor(null);
      }
      setDeactivateTarget(null);
      reload();
    } catch (err) {
      setNotice({
        variant: 'error',
        message: parseApiError(err, 'Failed to deactivate doctor.').message,
      });
      setDeactivateTarget(null);
    } finally {
      setDeactivating(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Doctor',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
            Dr. {getUserDisplayName(row.user)}
          </p>
          <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            @{row.user?.username || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'department',
      label: 'Department',
      render: (row) => (
        <div>
          <p className="text-sm text-[#222222] dark:text-[#F1F5F9]">
            {row.department?.name || '—'}
          </p>
          {row.department && !row.department.is_active && (
            <span className="text-[11px] text-amber-600 dark:text-amber-400">
              Dept inactive
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'specialization',
      label: 'Specialization & Qualification',
      render: (row) => (
        <div>
          <p className="text-sm text-[#222222] dark:text-[#F1F5F9]">
            {row.specialization || '—'}
          </p>
          <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            {row.qualification || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'experience',
      label: 'Exp.',
      render: (row) => (
        <span className="whitespace-nowrap text-[#71717A] dark:text-[#94A3B8]">
          {row.experience ?? 0} {row.experience === 1 ? 'yr' : 'yrs'}
        </span>
      ),
    },
    {
      key: 'consultation_fee',
      label: 'Fee',
      render: (row) => (
        <span className="whitespace-nowrap font-medium text-[#222222] dark:text-[#F1F5F9]">
          {formatCurrencyINR(row.consultation_fee)}
        </span>
      ),
    },
    {
      key: 'is_available',
      label: 'Availability',
      render: (row) => (
        <StatusBadge status={row.is_available ? 'available' : 'unavailable'} />
      ),
    },
    {
      key: 'account_status',
      label: 'Account Status',
      render: () => (
        <span
          title="The doctor API response does not currently expose user.is_active."
          className="text-xs text-[#71717A] dark:text-[#94A3B8]"
        >
          Not returned by API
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
            onClick={() => openDetails(row, 'profile')}
            title="View details"
            aria-label={`View Dr. ${getUserDisplayName(row.user)}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
          >
            <Eye className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => openDetails(row, 'availability')}
            title="Configure weekly availability"
            aria-label={`Manage availability for Dr. ${getUserDisplayName(row.user)}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
          >
            <CalendarClock className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit doctor"
            aria-label={`Edit Dr. ${getUserDisplayName(row.user)}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
          >
            <Pencil className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setDeactivateTarget(row)}
            title="Deactivate doctor"
            aria-label={`Deactivate Dr. ${getUserDisplayName(row.user)}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-rose-50 hover:text-rose-700 dark:text-[#94A3B8] dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
          >
            <UserX className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Doctors"
        subtitle="Register doctors, update profiles, configure weekly availability, and manage status."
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
              Add Doctor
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
        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 gap-3 border-b border-[#E5E7EB] p-4 sm:grid-cols-2 lg:grid-cols-[1fr_220px_200px_auto] lg:items-center dark:border-[#30434D]">
          <Input
            name="search_doctor"
            placeholder="Search name, specialization, or department..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            leftIcon={Search}
            aria-label="Search doctors"
          />

          <Select
            name="department_filter"
            value={departmentFilter}
            onChange={(e) => {
              setDepartmentFilter(e.target.value);
              setPage(1);
            }}
            options={departmentFilterOptions}
            aria-label="Filter by department"
          />

          <Select
            name="availability_filter"
            value={availabilityFilter}
            onChange={(e) => {
              setAvailabilityFilter(e.target.value);
              setPage(1);
            }}
            options={AVAILABILITY_FILTER_OPTIONS}
            aria-label="Filter by availability"
          />

          <span className="hidden text-right text-xs font-medium text-[#71717A] lg:block dark:text-[#94A3B8]">
            {doctors.length} {doctors.length === 1 ? 'doctor' : 'doctors'}
          </span>
        </div>

        <DataTable
          columns={columns}
          data={paginated}
          keyField="id"
          loading={loading}
          emptyIcon={Stethoscope}
          emptyTitle={
            searchQuery || departmentFilter || availabilityFilter
              ? 'No matching doctors'
              : 'No doctors registered yet'
          }
          emptyDescription={
            searchQuery || departmentFilter || availabilityFilter
              ? 'Try clearing or adjusting your search and filter criteria.'
              : 'Register a doctor to start configuring schedules and accepting appointments.'
          }
        />

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={doctors.length}
          onPageChange={setPage}
        />
      </Card>

      {/* Register / Edit Doctor Modal */}
      <Modal
        open={formOpen}
        size="lg"
        title={editingDoctor ? 'Edit Doctor Profile' : 'Register New Doctor'}
        subtitle={
          editingDoctor
            ? `Updating Dr. ${getUserDisplayName(editingDoctor.user)} (@${editingDoctor.user?.username})`
            : 'Creates a doctor user account and profile linked to an active department.'
        }
        onClose={closeFormModal}
        disableClose={saving}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={closeFormModal} disabled={saving}>
              Cancel
            </Button>
            <Button
              size="sm"
              type="submit"
              form="doctor-form"
              loading={saving}
            >
              {saving
                ? 'Saving...'
                : editingDoctor
                  ? 'Save Changes'
                  : 'Register Doctor'}
            </Button>
          </>
        }
      >
        <form id="doctor-form" onSubmit={handleSubmitForm} noValidate className="space-y-5">
          {formError && <ErrorAlert variant="error" message={formError} />}

          {/* Account Details */}
          <div className="space-y-3.5">
            <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
              Account Details
            </h4>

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
              {!editingDoctor && (
                <Input
                  label="Username"
                  name="username"
                  autoComplete="off"
                  value={form.username}
                  onChange={handleFieldChange}
                  leftIcon={User}
                  error={getFieldError('username')}
                  required
                />
              )}
              <Input
                label="Email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleFieldChange}
                leftIcon={Mail}
                error={getFieldError('email')}
              />
              {!editingDoctor && (
                <Input
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={form.password}
                  onChange={handleFieldChange}
                  leftIcon={Lock}
                  error={getFieldError('password')}
                  required
                />
              )}
            </div>
          </div>

          {/* Professional Profile */}
          <div className="space-y-3.5 border-t border-[#E5E7EB] pt-5 dark:border-[#30434D]">
            <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
              Professional Profile
            </h4>

            {activeDepartmentOptions.length === 0 && (
              <ErrorAlert
                variant="info"
                message="No active departments available. Please create or activate a department before registering a doctor."
              />
            )}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Select
                label="Department"
                name="department"
                placeholder="Select active department"
                options={activeDepartmentOptions}
                value={form.department}
                onChange={handleFieldChange}
                error={getFieldError('department')}
                required
              />
              <Input
                label="Specialization"
                name="specialization"
                placeholder="e.g. Cardiologist"
                value={form.specialization}
                onChange={handleFieldChange}
                error={getFieldError('specialization')}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Input
                label="Qualification"
                name="qualification"
                placeholder="e.g. MBBS, MD"
                value={form.qualification}
                onChange={handleFieldChange}
                error={getFieldError('qualification')}
                required
              />
              <Input
                label="Contact Number"
                name="contact"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit number"
                value={form.contact}
                onChange={handleFieldChange}
                leftIcon={Phone}
                helperText="Digits only, 10 characters."
                error={getFieldError('contact')}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Input
                label="Experience (years)"
                name="experience"
                type="number"
                min={0}
                step={1}
                value={form.experience}
                onChange={handleFieldChange}
                error={getFieldError('experience')}
                required
              />
              <Input
                label="Consultation Fee (₹)"
                name="consultation_fee"
                type="number"
                min={0}
                step="0.01"
                placeholder="e.g. 500"
                value={form.consultation_fee}
                onChange={handleFieldChange}
                error={getFieldError('consultation_fee')}
                required
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F7FAFA] px-4 py-3 dark:border-[#30434D] dark:bg-[#142129]">
              <div>
                <p className="text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  Available for appointments
                </p>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Controls booking availability only. It does not reactivate a
                  deactivated login account.
                </p>
              </div>
              <input
                type="checkbox"
                name="is_available"
                checked={form.is_available}
                onChange={handleFieldChange}
                className="h-4 w-4 rounded accent-[#4295A1]"
              />
            </label>
          </div>
        </form>
      </Modal>

      {/* Doctor Details + Weekly Availability Modal */}
      <Modal
        open={Boolean(selectedDoctor)}
        size="xl"
        title={
          selectedDoctor
            ? `Dr. ${getUserDisplayName(selectedDoctor.user)}`
            : 'Doctor Details'
        }
        subtitle={
          selectedDoctor
            ? `${selectedDoctor.specialization || ''} · ${
                selectedDoctor.department?.name || 'No department'
              }`
            : ''
        }
        onClose={() => setSelectedDoctor(null)}
        footer={
          selectedDoctor && (
            <>
              <Button
                variant="danger"
                size="sm"
                leftIcon={UserX}
                onClick={() => setDeactivateTarget(selectedDoctor)}
              >
                Deactivate Doctor
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={Pencil}
                onClick={() => {
                  const doc = selectedDoctor;
                  setSelectedDoctor(null);
                  openEditModal(doc);
                }}
              >
                Edit Profile
              </Button>
              <Button size="sm" onClick={() => setSelectedDoctor(null)}>
                Close
              </Button>
            </>
          )
        }
      >
        {selectedDoctor && (
          <div className="space-y-5">
            {/* Tabs */}
            <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#F7FAFA] p-1 dark:border-[#30434D] dark:bg-[#142129]">
              {[
                { id: 'profile', label: 'Profile Details' },
                { id: 'availability', label: 'Weekly Availability' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDetailTab(tab.id)}
                  className={`rounded-lg px-4 py-1.5 text-xs font-medium cursor-pointer ${
                    detailTab === tab.id
                      ? 'bg-white text-[#28636C] shadow-xs dark:bg-[#1B2933] dark:text-[#80C5CD]'
                      : 'text-[#71717A] hover:text-[#222222] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {detailTab === 'profile' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F7FAFA] p-4 sm:grid-cols-2 dark:border-[#30434D] dark:bg-[#142129]">
                  <div>
                    <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                      Username
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                      @{selectedDoctor.user?.username || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                      Email
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                      {selectedDoctor.user?.email || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                      Department
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                      {selectedDoctor.department?.name || '—'}
                      {selectedDoctor.department &&
                        !selectedDoctor.department.is_active && (
                          <span className="ml-2 text-xs text-amber-600 dark:text-amber-400">
                            (Inactive)
                          </span>
                        )}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                      Availability Status
                    </p>
                    <div className="mt-1">
                      <StatusBadge
                        status={
                          selectedDoctor.is_available ? 'available' : 'unavailable'
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                      Specialization
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                      {selectedDoctor.specialization || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                      Qualification
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                      {selectedDoctor.qualification || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                      Experience
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                      {selectedDoctor.experience ?? 0}{' '}
                      {selectedDoctor.experience === 1 ? 'year' : 'years'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                      Consultation Fee
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
                      {formatCurrencyINR(selectedDoctor.consultation_fee)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                      Contact
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                      {selectedDoctor.contact || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                      Registered On
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                      {formatDate(selectedDoctor.created_at)}
                    </p>
                  </div>
                </div>

                <ErrorAlert
                  variant="info"
                  message="Account login status (user.is_active) is not included in the doctor API response. Marking a doctor unavailable only affects new bookings and does not reactivate a deactivated login account."
                />
              </div>
            ) : (
              <DoctorAvailabilityPanel
                doctorId={selectedDoctor.id}
                doctorName={getUserDisplayName(selectedDoctor.user)}
              />
            )}
          </div>
        )}
      </Modal>

      {/* Deactivate Doctor Confirmation */}
      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title={`Deactivate Dr. ${getUserDisplayName(deactivateTarget?.user)}?`}
        description="This performs soft deactivation: it sets the doctor unavailable and disables their login account. Existing records are preserved, and account reactivation is not supported by the current backend API."
        confirmLabel={deactivating ? 'Deactivating...' : 'Deactivate Doctor'}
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
