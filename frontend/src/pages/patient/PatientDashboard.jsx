import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  History,
  Pill,
  RefreshCw,
} from 'lucide-react';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';
import ErrorAlert from '../../components/common/ErrorAlert';
import Button from '../../components/common/Button';
import PageHeader from '../../components/common/PageHeader';
import AppointmentTable from '../../components/common/AppointmentTable';
import DataTable from '../../components/common/DataTable';
import { useAuth } from '../../hooks/useAuth';
import { fetchPatientDashboard } from '../../api/dashboardApi';
import { parseApiError } from '../../utils/errors';
import { formatDate, formatTodayLabel, getUserDisplayName } from '../../utils/format';

export default function PatientDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const loadDashboard = useCallback(() => {
    setLoading(true);
    setError('');
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;
    fetchPatientDashboard()
      .then((response) => {
        if (active) setData(response?.data || {});
      })
      .catch((err) => {
        if (active) {
          setError(parseApiError(err, 'Failed to load your dashboard.').message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const prescriptionColumns = [
    {
      key: 'doctor_name',
      label: 'Doctor',
      render: (row) => (
        <span className="font-medium text-[#222222] dark:text-[#F1F5F9]">
          {row.doctor_name ? `Dr. ${row.doctor_name}` : '—'}
        </span>
      ),
    },
    {
      key: 'items',
      label: 'Medicines',
      render: (row) => {
        const count = Array.isArray(row.items) ? row.items.length : 0;
        const firstNames = (row.items || [])
          .slice(0, 2)
          .map((item) => item.medicine_name)
          .filter(Boolean)
          .join(', ');
        return (
          <div>
            <p className="text-sm text-[#222222] dark:text-[#F1F5F9]">
              {count} {count === 1 ? 'medicine' : 'medicines'}
            </p>
            {firstNames && (
              <p className="text-xs text-[#71717A] dark:text-[#94A3B8] truncate max-w-[260px]">
                {firstNames}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'instructions',
      label: 'Instructions',
      render: (row) => (
        <span className="line-clamp-2 max-w-[260px] text-[#71717A] dark:text-[#94A3B8]">
          {row.instructions || '—'}
        </span>
      ),
    },
    {
      key: 'created_at',
      label: 'Issued',
      render: (row) => (
        <span className="whitespace-nowrap text-[#71717A] dark:text-[#94A3B8]">
          {formatDate(row.created_at)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${getUserDisplayName(user)}`}
        subtitle={`${formatTodayLabel()} · Your health visits & prescriptions`}
        actions={
          <Button
            variant="outline"
            size="sm"
            leftIcon={RefreshCw}
            onClick={loadDashboard}
            loading={loading}
          >
            Refresh
          </Button>
        }
      />

      {error && <ErrorAlert variant="error" message={error} onRetry={loadDashboard} />}

      {/* KPI Cards matching PatientDashboardAPIView */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Upcoming Appointments"
          value={data?.upcoming_appointments}
          icon={CalendarClock}
          helper="Pending or confirmed"
          loading={loading}
          tone="mint"
        />
        <StatCard
          label="Previous Appointments"
          value={data?.previous_appointments}
          icon={History}
          helper="Past, completed, or cancelled"
          loading={loading}
          tone="white"
        />
        <StatCard
          label="Prescriptions"
          value={data?.total_prescriptions}
          icon={Pill}
          helper="From completed visits"
          loading={loading}
          tone="mint"
        />
      </section>

      {/* Upcoming Appointments */}
      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-[#E5E7EB] px-5 py-4 dark:border-[#30434D]">
          <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
            Upcoming Appointments
          </h3>
          <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            Your next scheduled visits
          </p>
        </div>
        <AppointmentTable
          appointments={data?.upcoming_appointment_list || []}
          loading={loading}
          variant="patient"
          emptyTitle="No upcoming appointments"
          emptyDescription="When you book an appointment, it will appear here."
        />
      </Card>

      {/* Recent Prescriptions */}
      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-[#E5E7EB] px-5 py-4 dark:border-[#30434D]">
          <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
            Recent Prescriptions
          </h3>
          <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            Latest prescriptions issued after completed consultations
          </p>
        </div>
        <DataTable
          columns={prescriptionColumns}
          data={data?.recent_prescriptions || []}
          keyField="id"
          loading={loading}
          emptyIcon={Pill}
          emptyTitle="No prescriptions yet"
          emptyDescription="Prescriptions from your completed visits will appear here."
        />
      </Card>

      {/* Previous Appointments */}
      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-[#E5E7EB] px-5 py-4 dark:border-[#30434D]">
          <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
            Previous Appointments
          </h3>
          <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            Recent visit history
          </p>
        </div>
        <AppointmentTable
          appointments={data?.previous_appointment_list || []}
          loading={loading}
          variant="patient"
          emptyTitle="No previous appointments"
          emptyDescription="Your completed, past, or cancelled appointments will appear here."
        />
      </Card>
    </div>
  );
}
