import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Eye,
  Pencil,
  Plus,
  Power,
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
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import {
  createDepartment,
  deleteDepartment,
  listDepartments,
  updateDepartment,
} from '../../api/departmentsApi';
import { parseApiError } from '../../utils/errors';
import { formatDate } from '../../utils/format';

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active only' },
  { value: 'inactive', label: 'Inactive only' },
];

const INITIAL_FORM = {
  name: '',
  description: '',
  is_active: true,
};

const PAGE_SIZE = 10;

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ variant: 'success', message: '' });
  const [refreshTick, setRefreshTick] = useState(0);

  // Client-side search & filter (backend GET /api/departments/ has no query filters)
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Form Modal (Add / Edit)
  const [formOpen, setFormOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Details Modal
  const [selectedDept, setSelectedDept] = useState(null);

  // Confirm Dialogs
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;
    listDepartments()
      .then((response) => {
        if (active) {
          setDepartments(Array.isArray(response?.data) ? response.data : []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(parseApiError(err, 'Failed to load departments.').message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTick]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return departments.filter((dept) => {
      const matchesQuery =
        !query ||
        dept.name?.toLowerCase().includes(query) ||
        dept.description?.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && dept.is_active) ||
        (statusFilter === 'inactive' && !dept.is_active);
      return matchesQuery && matchesStatus;
    });
  }, [departments, search, statusFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const openCreateModal = () => {
    setEditingDept(null);
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (dept) => {
    setEditingDept(dept);
    setForm({
      name: dept.name || '',
      description: dept.description || '',
      is_active: Boolean(dept.is_active),
    });
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingDept(null);
    setFieldErrors({});
    setFormError('');
  };

  const validateForm = () => {
    const errors = {};
    if (!form.name.trim()) {
      errors.name = 'Department name is required.';
    } else if (form.name.trim().length > 100) {
      errors.name = 'Department name cannot exceed 100 characters.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitForm = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validateForm()) return;

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      is_active: Boolean(form.is_active),
    };

    setSaving(true);
    try {
      if (editingDept) {
        await updateDepartment(editingDept.id, payload);
        setNotice({
          variant: 'success',
          message: `Department "${payload.name}" updated successfully.`,
        });
      } else {
        await createDepartment(payload);
        setNotice({
          variant: 'success',
          message: `Department "${payload.name}" created successfully.`,
        });
      }
      setFormOpen(false);
      setEditingDept(null);
      reload();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to save department.');
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    setNotice({ variant: 'success', message: '' });
    try {
      const nextActive = !toggleTarget.is_active;
      await updateDepartment(toggleTarget.id, { is_active: nextActive });
      setNotice({
        variant: 'success',
        message: `Department "${toggleTarget.name}" ${
          nextActive ? 'activated' : 'deactivated'
        } successfully.`,
      });
      setToggleTarget(null);
      reload();
    } catch (err) {
      setNotice({
        variant: 'error',
        message: parseApiError(err, 'Failed to update department status.').message,
      });
      setToggleTarget(null);
    } finally {
      setToggling(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setNotice({ variant: 'success', message: '' });
    try {
      await deleteDepartment(deleteTarget.id);
      setNotice({
        variant: 'success',
        message: `Department "${deleteTarget.name}" deleted successfully.`,
      });
      if (selectedDept?.id === deleteTarget.id) setSelectedDept(null);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to delete department.');
      setNotice({
        variant: 'error',
        message:
          parsed.status === 409
            ? parsed.message ||
              'This department has related doctor records and cannot be deleted. You can deactivate it instead.'
            : parsed.message,
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Department',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
            {row.name}
          </p>
        </div>
      ),
    },
    {
      key: 'description',
      label: 'Description',
      render: (row) => (
        <span className="line-clamp-2 max-w-[320px] text-[#71717A] dark:text-[#94A3B8]">
          {row.description || '—'}
        </span>
      ),
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) => (
        <StatusBadge status={row.is_active ? 'active' : 'inactive'} />
      ),
    },
    {
      key: 'created_at',
      label: 'Created',
      render: (row) => (
        <span className="whitespace-nowrap text-[#71717A] dark:text-[#94A3B8]">
          {formatDate(row.created_at)}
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
            onClick={() => setSelectedDept(row)}
            title="View details"
            aria-label={`View ${row.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
          >
            <Eye className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit department"
            aria-label={`Edit ${row.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
          >
            <Pencil className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setToggleTarget(row)}
            title={row.is_active ? 'Deactivate department' : 'Activate department'}
            aria-label={`${row.is_active ? 'Deactivate' : 'Activate'} ${row.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-amber-50 hover:text-amber-700 dark:text-[#94A3B8] dark:hover:bg-amber-950/40 dark:hover:text-amber-300 cursor-pointer"
          >
            <Power className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete department"
            aria-label={`Delete ${row.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-rose-50 hover:text-rose-700 dark:text-[#94A3B8] dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        subtitle="Create, organize, and manage hospital departments."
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
              Add Department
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
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#30434D]">
          <div className="w-full sm:max-w-xs">
            <Input
              name="search_department"
              placeholder="Search departments..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={Search}
              aria-label="Search departments"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="w-44">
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
            </div>
            <span className="hidden text-xs font-medium text-[#71717A] md:inline dark:text-[#94A3B8]">
              {filtered.length} {filtered.length === 1 ? 'department' : 'departments'}
            </span>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={paginated}
          keyField="id"
          loading={loading}
          emptyIcon={Building2}
          emptyTitle={
            search || statusFilter !== 'all'
              ? 'No matching departments'
              : 'No departments added yet'
          }
          emptyDescription={
            search || statusFilter !== 'all'
              ? 'Try adjusting your search or status filter.'
              : 'Create your first department to start organizing doctors and appointments.'
          }
        />

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={filtered.length}
          onPageChange={setPage}
        />
      </Card>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        title={editingDept ? 'Edit Department' : 'Add Department'}
        subtitle={
          editingDept
            ? 'Update department details and availability status.'
            : 'Create a new hospital department.'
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
              form="department-form"
              loading={saving}
            >
              {saving
                ? 'Saving...'
                : editingDept
                  ? 'Save Changes'
                  : 'Create Department'}
            </Button>
          </>
        }
      >
        <form id="department-form" onSubmit={handleSubmitForm} noValidate className="space-y-4">
          {formError && <ErrorAlert variant="error" message={formError} />}

          <Input
            label="Department Name"
            name="name"
            placeholder="e.g. Cardiology"
            value={form.name}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, name: e.target.value }));
              if (fieldErrors.name) {
                setFieldErrors((prev) => ({ ...prev, name: '' }));
              }
            }}
            error={fieldErrors.name}
            maxLength={100}
            required
          />

          <Textarea
            label="Description"
            name="description"
            rows={3}
            placeholder="Brief description of services provided in this department"
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
            error={fieldErrors.description}
          />

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F7FAFA] px-4 py-3 dark:border-[#30434D] dark:bg-[#142129]">
            <div>
              <p className="text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                Active Department
              </p>
              <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                Only active departments can be assigned to doctors.
              </p>
            </div>
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, is_active: e.target.checked }))
              }
              className="h-4 w-4 rounded accent-[#4295A1]"
            />
          </label>
        </form>
      </Modal>

      {/* Details Modal */}
      <Modal
        open={Boolean(selectedDept)}
        title={selectedDept?.name || 'Department Details'}
        subtitle="Department information"
        onClose={() => setSelectedDept(null)}
        footer={
          selectedDept && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedDept(null)}
              >
                Close
              </Button>
              <Button
                size="sm"
                leftIcon={Pencil}
                onClick={() => {
                  const dept = selectedDept;
                  setSelectedDept(null);
                  openEditModal(dept);
                }}
              >
                Edit Department
              </Button>
            </>
          )
        }
      >
        {selectedDept && (
          <dl className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3 dark:border-[#30434D]">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                Status
              </dt>
              <dd>
                <StatusBadge
                  status={selectedDept.is_active ? 'active' : 'inactive'}
                />
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                Description
              </dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#222222] dark:text-[#F1F5F9]">
                {selectedDept.description || 'No description provided.'}
              </dd>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#E5E7EB] bg-[#F7FAFA] p-4 dark:border-[#30434D] dark:bg-[#142129]">
              <div>
                <dt className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Created On
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {formatDate(selectedDept.created_at)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Last Updated
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                  {formatDate(selectedDept.updated_at)}
                </dd>
              </div>
            </div>
          </dl>
        )}
      </Modal>

      {/* Activate / Deactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.is_active
            ? `Deactivate "${toggleTarget?.name}"?`
            : `Activate "${toggleTarget?.name}"?`
        }
        description={
          toggleTarget?.is_active
            ? 'Inactive departments cannot be selected for new doctors or department transfers.'
            : 'Activating this department makes it available for doctor assignments.'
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

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This will permanently delete the department if no doctors or related records are linked to it. Protected departments cannot be deleted."
        confirmLabel={deleting ? 'Deleting...' : 'Delete Department'}
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
