import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ReceiptText,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';
import ErrorAlert from '../../components/common/ErrorAlert';
import Button from '../../components/common/Button';
import PageHeader from '../../components/common/PageHeader';
import AppointmentTable from '../../components/common/AppointmentTable';
import { useAuth } from '../../hooks/useAuth';
import { fetchReceptionistDashboard } from '../../api/dashboardApi';
import { parseApiError } from '../../utils/errors';
import { formatTodayLabel, getUserDisplayName } from '../../utils/format';

export default function ReceptionistDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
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
    fetchReceptionistDashboard()
      .then((response) => {
        if (active) setData(response?.data || {});
      })
      .catch((err) => {
        if (active) {
          setError(
            parseApiError(err, 'Failed to load receptionist dashboard.').message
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${getUserDisplayName(user)}`}
        subtitle={`${formatTodayLabel()} · Front-desk & billing overview`}
        actions={
          <>
            <Link to="/receptionist/patient-registration">
              <Button variant="secondary" size="sm" leftIcon={UserPlus}>
                Register Patient
              </Button>
            </Link>
            <Link to="/receptionist/appointments?tab=book">
              <Button size="sm" leftIcon={CalendarPlus}>
                Book Appointment
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              leftIcon={RefreshCw}
              onClick={loadDashboard}
              loading={loading}
            >
              Refresh
            </Button>
          </>
        }
      />

      {error && (
        <ErrorAlert variant="error" message={error} onRetry={loadDashboard} />
      )}

      {/* KPI Cards matching ReceptionistDashboardAPIView */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Link to="/receptionist/appointments" className="block hover:opacity-95">
          <StatCard
            label="Today's Appointments"
            value={data?.today_appointments}
            icon={CalendarCheck2}
            loading={loading}
            tone="mint"
          />
        </Link>
        <Link
          to="/receptionist/patient-registration"
          className="block hover:opacity-95"
        >
          <StatCard
            label="New Today"
            value={data?.today_registrations}
            icon={UserPlus}
            helper="Patient registrations"
            loading={loading}
            tone="mint"
          />
        </Link>
        <Link to="/receptionist/patients" className="block hover:opacity-95">
          <StatCard
            label="Active Patients"
            value={data?.total_patients}
            icon={Users}
            loading={loading}
            tone="white"
          />
        </Link>
        <Link
          to="/receptionist/billing?status=pending"
          className="block hover:opacity-95"
        >
          <StatCard
            label="Pending Bills"
            value={data?.pending_bills}
            icon={Clock}
            helper="Awaiting payment"
            loading={loading}
            tone="white"
          />
        </Link>
        <Link
          to="/receptionist/billing?status=paid"
          className="block hover:opacity-95"
        >
          <StatCard
            label="Paid Bills"
            value={data?.paid_bills}
            icon={CheckCircle2}
            helper="Settled invoices"
            loading={loading}
            tone="white"
          />
        </Link>
      </section>

      {/* Today's Appointments Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] px-5 py-4 dark:border-[#30434D]">
          <div>
            <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
              Today&apos;s Appointments
            </h3>
            <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
              Active patient visits scheduled for today
            </p>
          </div>
          <Link
            to="/receptionist/appointments"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#4295A1] hover:underline dark:text-[#80C5CD]"
          >
            Manage all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <AppointmentTable
          appointments={data?.today_appointment_list || []}
          loading={loading}
          variant="staff"
          emptyTitle="No appointments scheduled today"
          emptyDescription="Booked appointments for today will appear here."
          onRowClick={(appt) =>
            navigate(`/receptionist/appointments?appointment=${appt.id}`)
          }
        />
      </Card>

      {/* Quick Actions */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            title: 'Patient List',
            description: 'Search, inspect, and update active patient records.',
            to: '/receptionist/patients',
            icon: Users,
          },
          {
            title: 'Appointments & Booking',
            description: 'Book new slots, confirm visits, or reschedule.',
            to: '/receptionist/appointments',
            icon: CalendarCheck2,
          },
          {
            title: 'Billing & Receipts',
            description: 'Generate bills, record payments, and print receipts.',
            to: '/receptionist/billing',
            icon: ReceiptText,
          },
        ].map(({ title, description, to, icon: Icon }) => (
          <Link key={to} to={to} className="group block">
            <Card className="h-full hover:border-[#4295A1]/60 dark:hover:border-[#80C5CD]/50">
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DBEFED] text-[#4295A1] dark:bg-[#263640] dark:text-[#80C5CD]">
                  <Icon className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <ArrowRight
                  className="h-4 w-4 text-[#71717A] transition-transform group-hover:translate-x-0.5 group-hover:text-[#4295A1] dark:text-[#94A3B8] dark:group-hover:text-[#80C5CD]"
                  strokeWidth={1.8}
                />
              </div>
              <h4 className="mt-4 font-display text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
                {title}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#71717A] dark:text-[#94A3B8]">
                {description}
              </p>
            </Card>
          </Link>
        ))}
      </section>
    </div>
  );
}
