import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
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
  listReceptionists,
  createReceptionist,
  updateReceptionist,
  updateReceptionistStatus,
} from '../../api/receptionistsApi';

import { parseApiError } from '../../utils/errors';
import { formatDate } from '../../utils/format';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active only' },
  { value: 'inactive', label: 'Inactive only' },
];

const INITIAL_FORM = {
  username: '',
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  confirm_password: '',
};

const PAGE_SIZE = 10;

const ACTION_CLASS =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer';

function fullName(user) {
  return (
    `${user.first_name || ''} ${user.last_name || ''}`.trim()
    || user.username
  );
}

export default function ReceptionistsPage() {
  const [receptionists, setReceptionists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({
    variant: 'success',
    message: '',
  });

  const [refreshTick, setRefreshTick] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [selected, setSelected] = useState(null);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    setPage(1);
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;

    listReceptionists()
      .then((response) => {
        if (active) {
          setReceptionists(
            Array.isArray(response?.data)
              ? response.data
              : []
          );
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            parseApiError(
              err,
              'Failed to load receptionists.'
            ).message
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTick]);

  const activeCount = receptionists.filter(
    (user) => user.is_active
  ).length;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return receptionists.filter((user) => {
      const matchesSearch =
        !query ||
        [
          fullName(user),
          user.username,
          user.email,
        ].some((value) =>
          String(value || '').toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && user.is_active) ||
        (statusFilter === 'inactive' && !user.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [receptionists, search, statusFilter]);

  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  );

  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const openCreateModal = () => {
    setEditing(null);
    setForm({ ...INITIAL_FORM });
    setFieldErrors({});
    setFormError('');
    setShowPassword(false);
    setFormOpen(true);
  };

  const openEditModal = (user) => {
    setEditing(user);
    setForm({
      ...INITIAL_FORM,
      username: user.username || '',
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      email: user.email || '',
    });

    setFieldErrors({});
    setFormError('');
    setShowPassword(false);
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (saving) return;

    setFormOpen(false);
    setEditing(null);
    setForm({ ...INITIAL_FORM });
    setFieldErrors({});
    setFormError('');
    setShowPassword(false);
  };

  const changeField = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFieldErrors((previous) => ({
      ...previous,
      [name]: '',
    }));
  };

  const validateForm = () => {
    const errors = {};

    if (!form.first_name.trim()) {
      errors.first_name = 'First name is required.';
    }

    if (!form.email.trim()) {
      errors.email = 'Email is required.';
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      errors.email = 'Enter a valid email address.';
    }

    if (!editing) {
      if (!form.username.trim()) {
        errors.username = 'Username is required.';
      } else if (
        !/^[\p{L}\p{N}_@.+-]+$/u.test(form.username.trim())
      ) {
        errors.username = 'Enter a valid username.';
      }

      if (!form.password) {
        errors.password = 'Password is required.';
      } else if (form.password.length < 8) {
        errors.password =
          'Password must contain at least 8 characters.';
      }

      if (form.password !== form.confirm_password) {
        errors.confirm_password = 'Passwords do not match.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setFormError('');

    if (!validateForm()) return;

    const payload = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      email: form.email.trim(),
    };

    setSaving(true);

    try {
      if (editing) {
        await updateReceptionist(editing.id, payload);
      } else {
        await createReceptionist({
          ...payload,
          username: form.username.trim(),
          password: form.password,
        });
      }

      setNotice({
        variant: 'success',
        message: editing
          ? 'Receptionist updated successfully.'
          : 'Receptionist created successfully.',
      });

      setFormOpen(false);
      setEditing(null);
      setForm({ ...INITIAL_FORM });
      setShowPassword(false);
      reload();
    } catch (err) {
      const parsed = parseApiError(
        err,
        'Failed to save receptionist.'
      );

      setFieldErrors(parsed.fieldErrors || {});
      setFormError(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget || toggling) return;

    setToggling(true);

    try {
      const nextActive = !toggleTarget.is_active;

      await updateReceptionistStatus(
        toggleTarget.id,
        nextActive
      );

      setNotice({
        variant: 'success',
        message: `Receptionist ${
          nextActive ? 'activated' : 'deactivated'
        } successfully.`,
      });

      setToggleTarget(null);
      reload();
    } catch (err) {
      setNotice({
        variant: 'error',
        message: parseApiError(
          err,
          'Failed to update account status.'
        ).message,
      });

      setToggleTarget(null);
    } finally {
      setToggling(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Receptionist',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DBEFED] text-xs font-semibold text-[#28636C] dark:bg-[#263640] dark:text-[#80C5CD]">
            {fullName(row).slice(0, 1).toUpperCase()}
          </div>

          <div className="min-w-0">
            <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
              {fullName(row)}
            </p>
            <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
              @{row.username}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      render: (row) => (
        <span className="text-[#71717A] dark:text-[#94A3B8]">
          {row.email || '—'}
        </span>
      ),
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.is_active ? 'active' : 'inactive'}
        />
      ),
    },
    {
      key: 'date_joined',
      label: 'Joined',
      render: (row) => (
        <span className="whitespace-nowrap text-[#71717A] dark:text-[#94A3B8]">
          {formatDate(row.date_joined)}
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
            onClick={() => setSelected(row)}
            title="View details"
            aria-label={`View ${fullName(row)}`}
            className={ACTION_CLASS}
          >
            <Eye className="h-4 w-4" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit receptionist"
            aria-label={`Edit ${fullName(row)}`}
            className={ACTION_CLASS}
          >
            <Pencil className="h-4 w-4" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={() => setToggleTarget(row)}
            title={row.is_active ? 'Deactivate' : 'Activate'}
            aria-label={`${row.is_active ? 'Deactivate' : 'Activate'} ${fullName(row)}`}
            className={ACTION_CLASS}
          >
            <Power className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>
      ),
    },
  ];

  const stats = [
    {
      label: 'Total Receptionists',
      value: receptionists.length,
      icon: Users,
    },
    {
      label: 'Active Accounts',
      value: activeCount,
      icon: UserCheck,
    },
    {
      label: 'Inactive Accounts',
      value: receptionists.length - activeCount,
      icon: UserX,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Receptionists"
        subtitle="Manage receptionist accounts and access permissions."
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

            <Button
              size="sm"
              leftIcon={Plus}
              onClick={openCreateModal}
            >
              Add Receptionist
            </Button>
          </>
        }
      />

      {notice.message && (
        <ErrorAlert
          variant={notice.variant}
          message={notice.message}
          onDismiss={() =>
            setNotice({ variant: 'success', message: '' })
          }
        />
      )}

      {error && (
        <ErrorAlert
          variant="error"
          message={error}
          onRetry={reload}
        />
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#DBEFED] text-[#4295A1] dark:bg-[#263640] dark:text-[#80C5CD]">
                <Icon className="h-5 w-5" strokeWidth={1.8} />
              </div>

              <div>
                <p className="text-xs font-medium text-[#71717A] dark:text-[#94A3B8]">
                  {label}
                </p>

                <p className="mt-1 font-display text-2xl font-semibold text-[#222222] dark:text-[#F1F5F9]">
                  {loading || error ? '—' : value}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#30434D]">
          <div className="w-full sm:max-w-xs">
            <Input
              name="search_receptionist"
              placeholder="Search receptionists..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              leftIcon={Search}
              aria-label="Search receptionists"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="w-full sm:w-44">
              <Select
                name="status_filter"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                options={STATUS_OPTIONS}
                aria-label="Filter by status"
              />
            </div>

            <span className="hidden whitespace-nowrap text-xs font-medium text-[#71717A] md:inline dark:text-[#94A3B8]">
              {filtered.length} receptionists
            </span>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={error ? [] : paginated}
          keyField="id"
          loading={loading}
          emptyIcon={Users}
          emptyTitle={
            error
              ? 'Unable to load receptionists'
              : search || statusFilter !== 'all'
                ? 'No matching receptionists'
                : 'No receptionists added yet'
          }
          emptyDescription={
            error
              ? 'Refresh the page to try again.'
              : search || statusFilter !== 'all'
                ? 'Try adjusting your search or filter.'
                : 'Create your first receptionist account.'
          }
        />

        {!error && (
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        )}
      </Card>

      <Modal
        open={formOpen}
        title={editing ? 'Edit Receptionist' : 'Add Receptionist'}
        subtitle={
          editing
            ? 'Update receptionist account information.'
            : 'Create a new receptionist login account.'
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
              form="receptionist-form"
              loading={saving}
            >
              {saving
                ? 'Saving...'
                : editing
                  ? 'Save Changes'
                  : 'Create Receptionist'}
            </Button>
          </>
        }
      >
        <form
          id="receptionist-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          {formError && (
            <ErrorAlert variant="error" message={formError} />
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              name="first_name"
              value={form.first_name}
              onChange={(event) =>
                changeField('first_name', event.target.value)
              }
              error={fieldErrors.first_name}
              maxLength={150}
              placeholder="First name"
              required
            />

            <Input
              label="Last Name"
              name="last_name"
              value={form.last_name}
              onChange={(event) =>
                changeField('last_name', event.target.value)
              }
              error={fieldErrors.last_name}
              maxLength={150}
              placeholder="Last name"
            />
          </div>

          <Input
            label="Username"
            name="username"
            value={form.username}
            onChange={(event) =>
              changeField('username', event.target.value)
            }
            error={fieldErrors.username}
            maxLength={150}
            autoComplete="off"
            placeholder="e.g. receptionist1"
            disabled={Boolean(editing)}
            required
          />

          <Input
            label="Email Address"
            name="email"
            type="email"
            value={form.email}
            onChange={(event) =>
              changeField('email', event.target.value)
            }
            error={fieldErrors.email}
            maxLength={254}
            placeholder="receptionist@example.com"
            required
          />

          {!editing && (
            <>
              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(event) =>
                  changeField('password', event.target.value)
                }
                error={fieldErrors.password}
                autoComplete="new-password"
                placeholder="Enter a strong password"
                required
              />

              <Input
                label="Confirm Password"
                name="confirm_password"
                type={showPassword ? 'text' : 'password'}
                value={form.confirm_password}
                onChange={(event) =>
                  changeField(
                    'confirm_password',
                    event.target.value
                  )
                }
                error={fieldErrors.confirm_password}
                autoComplete="new-password"
                placeholder="Confirm password"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#28636C] dark:text-[#80C5CD]"
              >
                {showPassword
                  ? <EyeOff className="h-4 w-4" />
                  : <Eye className="h-4 w-4" />}
                {showPassword ? 'Hide passwords' : 'Show passwords'}
              </button>

              <div className="rounded-xl border border-[#CCE5E7] bg-[#DBEFED]/40 p-3 text-xs leading-relaxed text-[#28636C] dark:border-[#30434D] dark:bg-[#263640] dark:text-[#80C5CD]">
                This account will receive receptionist permissions.
                The receptionist can log in using the username
                and password created here.
              </div>
            </>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(selected)}
        title={selected ? fullName(selected) : 'Receptionist Details'}
        subtitle="Receptionist account information"
        onClose={() => setSelected(null)}
        footer={
          selected && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelected(null)}
              >
                Close
              </Button>

              <Button
                size="sm"
                leftIcon={Pencil}
                onClick={() => {
                  const user = selected;
                  setSelected(null);
                  openEditModal(user);
                }}
              >
                Edit Receptionist
              </Button>
            </>
          )
        }
      >
        {selected && (
          <dl className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3 dark:border-[#30434D]">
              <dt className="text-sm text-[#71717A] dark:text-[#94A3B8]">
                Account Status
              </dt>

              <dd>
                <StatusBadge
                  status={selected.is_active ? 'active' : 'inactive'}
                />
              </dd>
            </div>

            {[
              ['Full Name', fullName(selected)],
              ['Username', selected.username],
              ['Email', selected.email || '—'],
              ['Role', 'Receptionist'],
              ['Joined On', formatDate(selected.date_joined)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  {label}
                </dt>

                <dd className="mt-1 break-words text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget
            ? `${toggleTarget.is_active ? 'Deactivate' : 'Activate'} "${fullName(toggleTarget)}"?`
            : 'Update account status'
        }
        description={
          toggleTarget?.is_active
            ? 'This receptionist will lose login access and their current authentication token will be revoked. Existing appointments and billing records will be preserved.'
            : 'This receptionist will be able to log in again using their existing credentials.'
        }
        confirmLabel={
          toggleTarget?.is_active ? 'Deactivate' : 'Activate'
        }
        variant={toggleTarget?.is_active ? 'danger' : 'primary'}
        loading={toggling}
        onConfirm={handleConfirmToggle}
        onCancel={() => {
          if (!toggling) setToggleTarget(null);
        }}
      />
    </div>
  );
}
