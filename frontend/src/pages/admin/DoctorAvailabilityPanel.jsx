import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import StatusBadge from '../../components/common/StatusBadge';
import ErrorAlert from '../../components/common/ErrorAlert';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import {
  createDoctorAvailability,
  listDoctorAvailability,
  removeDoctorAvailability,
  updateDoctorAvailability,
} from '../../api/doctorsApi';
import { parseApiError } from '../../utils/errors';
import {
  DAY_OF_WEEK_OPTIONS,
  formatTime,
  toTimeInputValue,
} from '../../utils/format';

const INITIAL_FORM = {
  day_of_week: '',
  start_time: '09:00',
  end_time: '17:00',
  slot_duration: '30',
  is_active: true,
};

function timeToMinutes(timeStr) {
  if (!timeStr) return NaN;
  const [h, m] = String(timeStr).split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

function normalizeTimeForApi(timeStr) {
  if (!timeStr) return '';
  return timeStr.length === 5 ? `${timeStr}:00` : timeStr;
}

export default function DoctorAvailabilityPanel({ doctorId, doctorName }) {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ variant: 'success', message: '' });
  const [refreshTick, setRefreshTick] = useState(0);

  // Inline Add / Edit Form state
  const [formVisible, setFormVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Confirm Dialogs
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (!doctorId) return undefined;
    let active = true;
    listDoctorAvailability(doctorId)
      .then((response) => {
        if (active) {
          const rows = Array.isArray(response?.data) ? response.data : [];
          rows.sort((a, b) => a.day_of_week - b.day_of_week);
          setSchedules(rows);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            parseApiError(err, 'Failed to load doctor availability schedule.').message
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [doctorId, refreshTick]);

  const openAddForm = () => {
    const usedDays = new Set(schedules.map((s) => s.day_of_week));
    const firstAvailableDay = DAY_OF_WEEK_OPTIONS.find(
      (d) => !usedDays.has(d.value)
    );
    setEditingItem(null);
    setForm({
      ...INITIAL_FORM,
      day_of_week: firstAvailableDay ? String(firstAvailableDay.value) : '',
    });
    setFieldErrors({});
    setFormError('');
    setFormVisible(true);
  };

  const openEditForm = (item) => {
    setEditingItem(item);
    setForm({
      day_of_week: String(item.day_of_week),
      start_time: toTimeInputValue(item.start_time),
      end_time: toTimeInputValue(item.end_time),
      slot_duration: String(item.slot_duration),
      is_active: Boolean(item.is_active),
    });
    setFieldErrors({});
    setFormError('');
    setFormVisible(true);
  };

  const cancelForm = () => {
    if (saving) return;
    setFormVisible(false);
    setEditingItem(null);
    setFieldErrors({});
    setFormError('');
  };

  const validate = () => {
    const errors = {};
    const dayNum = Number(form.day_of_week);
    if (form.day_of_week === '' || Number.isNaN(dayNum) || dayNum < 0 || dayNum > 6) {
      errors.day_of_week = 'Please select a day of the week.';
    } else if (
      schedules.some(
        (s) => s.day_of_week === dayNum && s.id !== editingItem?.id
      )
    ) {
      errors.day_of_week =
        'A schedule already exists for this day. Edit the existing entry instead.';
    }

    if (!form.start_time) errors.start_time = 'Start time is required.';
    if (!form.end_time) errors.end_time = 'End time is required.';

    const startMin = timeToMinutes(form.start_time);
    const endMin = timeToMinutes(form.end_time);
    if (!Number.isNaN(startMin) && !Number.isNaN(endMin) && endMin <= startMin) {
      errors.end_time = 'End time must be later than start time.';
    }

    const duration = Number(form.slot_duration);
    if (!form.slot_duration || !Number.isInteger(duration) || duration <= 0) {
      errors.slot_duration = 'Slot duration must be a positive whole number of minutes.';
    } else if (
      !Number.isNaN(startMin) &&
      !Number.isNaN(endMin) &&
      endMin > startMin &&
      duration > endMin - startMin
    ) {
      errors.slot_duration = 'Slot duration cannot exceed total working hours.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setNotice({ variant: 'success', message: '' });
    if (!validate()) return;

    const payload = {
      doctor: doctorId,
      day_of_week: Number(form.day_of_week),
      start_time: normalizeTimeForApi(form.start_time),
      end_time: normalizeTimeForApi(form.end_time),
      slot_duration: Number(form.slot_duration),
      is_active: Boolean(form.is_active),
    };

    setSaving(true);
    try {
      if (editingItem) {
        await updateDoctorAvailability(editingItem.id, payload);
        setNotice({
          variant: 'success',
          message: `${editingItem.day_name || 'Day'} schedule updated successfully.`,
        });
      } else {
        await createDoctorAvailability(payload);
        setNotice({
          variant: 'success',
          message: 'Weekly availability added successfully.',
        });
      }
      setFormVisible(false);
      setEditingItem(null);
      reload();
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to save availability schedule.');
      setFieldErrors(parsed.fieldErrors);
      setFormError(
        parsed.status === 409
          ? parsed.message || 'This schedule conflicts with an existing working day.'
          : parsed.message
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      const nextActive = !toggleTarget.is_active;
      await updateDoctorAvailability(toggleTarget.id, { is_active: nextActive });
      setNotice({
        variant: 'success',
        message: `${toggleTarget.day_name} schedule ${
          nextActive ? 'activated' : 'deactivated'
        }.`,
      });
      setToggleTarget(null);
      reload();
    } catch (err) {
      setNotice({
        variant: 'error',
        message: parseApiError(err, 'Failed to update schedule status.').message,
      });
      setToggleTarget(null);
    } finally {
      setToggling(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await removeDoctorAvailability(removeTarget.id);
      setNotice({
        variant: 'success',
        message: `${removeTarget.day_name} schedule deactivated. Existing appointments are not automatically rescheduled.`,
      });
      setRemoveTarget(null);
      reload();
    } catch (err) {
      setNotice({
        variant: 'error',
        message: parseApiError(err, 'Failed to deactivate schedule.').message,
      });
      setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="font-display text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
            Weekly Availability Schedule
          </h4>
          <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            Manage working days, hours, and slot duration for Dr. {doctorName}.
            Changing availability does not automatically reschedule existing
            appointments.
          </p>
        </div>

        {!formVisible && (
          <Button
            size="sm"
            variant="secondary"
            leftIcon={Plus}
            onClick={openAddForm}
            disabled={schedules.length >= 7}
          >
            Add Day
          </Button>
        )}
      </div>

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

      {/* Inline Add / Edit Form */}
      {formVisible && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-2xl border border-[#CCE5E7] bg-[#DBEFED]/35 p-4 dark:border-[#30434D] dark:bg-[#142129]"
        >
          <p className="font-display text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
            {editingItem
              ? `Edit ${editingItem.day_name} Schedule`
              : 'Add Working Day'}
          </p>

          {formError && <ErrorAlert variant="error" message={formError} />}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Day of Week"
              name="day_of_week"
              placeholder="Select day"
              options={DAY_OF_WEEK_OPTIONS}
              value={form.day_of_week}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, day_of_week: e.target.value }));
                setFieldErrors((prev) => ({ ...prev, day_of_week: '' }));
              }}
              error={fieldErrors.day_of_week}
              disabled={Boolean(editingItem)}
              required
            />

            <Input
              label="Slot Duration (minutes)"
              name="slot_duration"
              type="number"
              min={1}
              step={1}
              value={form.slot_duration}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, slot_duration: e.target.value }));
                setFieldErrors((prev) => ({ ...prev, slot_duration: '' }));
              }}
              error={fieldErrors.slot_duration}
              required
            />

            <Input
              label="Start Time"
              name="start_time"
              type="time"
              value={form.start_time}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, start_time: e.target.value }));
                setFieldErrors((prev) => ({ ...prev, start_time: '', end_time: '' }));
              }}
              error={fieldErrors.start_time}
              required
            />

            <Input
              label="End Time"
              name="end_time"
              type="time"
              value={form.end_time}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, end_time: e.target.value }));
                setFieldErrors((prev) => ({ ...prev, end_time: '' }));
              }}
              error={fieldErrors.end_time}
              required
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#222222] dark:text-[#F1F5F9]">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, is_active: e.target.checked }))
              }
              className="h-4 w-4 rounded accent-[#4295A1]"
            />
            <span>Active schedule</span>
          </label>

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={cancelForm} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              {saving
                ? 'Saving...'
                : editingItem
                  ? 'Save Schedule'
                  : 'Add Schedule'}
            </Button>
          </div>
        </form>
      )}

      {/* Weekly Timetable Table */}
      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-11 animate-pulse rounded-xl bg-[#F4F4F5] dark:bg-[#263640]"
            />
          ))}
        </div>
      ) : schedules.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No weekly schedule configured"
          description="Add working days and hours so patients and staff can book appointment slots."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] dark:border-[#30434D]">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F7FAFA] dark:border-[#30434D] dark:bg-[#142129]">
                <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Day
                </th>
                <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Working Hours
                </th>
                <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Slot Duration
                </th>
                <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Status
                </th>
                <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#30434D]">
              {schedules.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-[#DBEFED]/20 dark:hover:bg-[#263640]/40"
                >
                  <td className="px-4 py-3 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                    {item.day_name}
                  </td>
                  <td className="px-4 py-3 text-sm text-[#222222] dark:text-[#F1F5F9] whitespace-nowrap">
                    {formatTime(item.start_time)} – {formatTime(item.end_time)}
                  </td>
                  <td className="px-4 py-3 text-sm text-[#71717A] dark:text-[#94A3B8]">
                    {item.slot_duration} min
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={item.is_active ? 'active' : 'inactive'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        title={`Edit ${item.day_name}`}
                        aria-label={`Edit ${item.day_name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#DBEFED]/70 hover:text-[#28636C] dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#80C5CD] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setToggleTarget(item)}
                        title={
                          item.is_active
                            ? `Deactivate ${item.day_name}`
                            : `Activate ${item.day_name}`
                        }
                        aria-label={`${item.is_active ? 'Deactivate' : 'Activate'} ${item.day_name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-amber-50 hover:text-amber-700 dark:text-[#94A3B8] dark:hover:bg-amber-950/40 dark:hover:text-amber-300 cursor-pointer"
                      >
                        <Power className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </button>
                      {item.is_active && (
                        <button
                          type="button"
                          onClick={() => setRemoveTarget(item)}
                          title={`Remove active ${item.day_name} schedule`}
                          aria-label={`Deactivate ${item.day_name} schedule`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-rose-50 hover:text-rose-700 dark:text-[#94A3B8] dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.is_active
            ? `Deactivate ${toggleTarget?.day_name} schedule?`
            : `Activate ${toggleTarget?.day_name} schedule?`
        }
        description={
          toggleTarget?.is_active
            ? 'New appointments will not be bookable for this day. Existing appointments are not automatically changed.'
            : 'This day will become active for future appointment bookings.'
        }
        confirmLabel={toggleTarget?.is_active ? 'Deactivate' : 'Activate'}
        variant={toggleTarget?.is_active ? 'danger' : 'primary'}
        loading={toggling}
        onConfirm={handleConfirmToggle}
        onCancel={() => {
          if (!toggling) setToggleTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title={`Remove ${removeTarget?.day_name} from active schedule?`}
        description="The backend performs soft deactivation (sets is_active to false) rather than permanent deletion. Existing appointments are not affected automatically."
        confirmLabel={removing ? 'Removing...' : 'Deactivate Schedule'}
        variant="danger"
        loading={removing}
        onConfirm={handleConfirmRemove}
        onCancel={() => {
          if (!removing) setRemoveTarget(null);
        }}
      />
    </div>
  );
}
