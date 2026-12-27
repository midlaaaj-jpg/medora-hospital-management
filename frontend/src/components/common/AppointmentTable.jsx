import { CalendarDays } from 'lucide-react';
import DataTable from './DataTable';
import StatusBadge from './StatusBadge';
import { formatDateIN, formatTimeIN } from '../../utils/format';

export default function AppointmentTable({
  appointments = [],
  loading = false,
  variant = 'staff', // 'doctor' | 'patient' | 'staff'
  emptyTitle = 'No appointments scheduled',
  emptyDescription = 'Appointments matching this view will appear here once scheduled.',
  onRowClick,
}) {
  const columns = [];

  if (variant !== 'patient') {
    columns.push({
      key: 'patient_name',
      label: 'Patient',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-[#222222] dark:text-[#F1F5F9] truncate">
            {row.patient_name || '—'}
          </p>
          {row.patient_code && (
            <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
              {row.patient_code}
            </p>
          )}
        </div>
      ),
    });
  }

  if (variant !== 'doctor') {
    columns.push({
      key: 'doctor_name',
      label: 'Doctor',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-[#222222] dark:text-[#F1F5F9] truncate">
            {row.doctor_name ? `Dr. ${row.doctor_name}` : '—'}
          </p>
          {row.department_name && (
            <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
              {row.department_name}
            </p>
          )}
        </div>
      ),
    });
  }

  columns.push(
    {
      key: 'schedule',
      label: 'Date & Time',
      render: (row) => (
        <div className="whitespace-nowrap">
          <p className="font-medium text-[#222222] dark:text-[#F1F5F9]">
            {formatDateIN(row.appointment_date)}
          </p>
          <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            {formatTimeIN(row.appointment_time)}
            {row.slot_duration ? ` · ${row.slot_duration} min` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (row) => (
        <span className="line-clamp-2 max-w-[240px] text-[#71717A] dark:text-[#94A3B8]">
          {row.reason || 'General consultation'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    }
  );

  return (
    <DataTable
      columns={columns}
      data={appointments}
      keyField="id"
      loading={loading}
      emptyIcon={CalendarDays}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      onRowClick={onRowClick}
    />
  );
}
