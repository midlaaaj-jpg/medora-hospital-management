import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  LayoutDashboard,
  Pill,
  Stethoscope,
  Users,
} from 'lucide-react';
import { MedoraMark } from '../common/MedoraLogo';

const SAMPLE_ROWS = [
  { name: 'Patient A.', dept: 'Cardiology', time: '09:30 AM', status: 'Confirmed' },
  { name: 'Patient B.', dept: 'Neurology', time: '10:15 AM', status: 'Pending' },
  { name: 'Patient C.', dept: 'Pediatrics', time: '11:00 AM', status: 'Completed' },
];

/**
 * Original illustrative laptop + smartphone preview built purely with CSS,
 * SVG, and Lucide icons. Clearly labeled as an illustrative preview.
 */
export default function DeviceMockup() {
  return (
    <div
      className="relative mx-auto w-full max-w-[540px] select-none pt-2 pb-6"
      aria-label="Illustrative preview of the Medora interface on laptop and mobile"
    >
      {/* Subtle floating illustrative label */}
      <div className="mb-3 flex justify-center lg:justify-start">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4295A1]/25 bg-white/80 px-3 py-1 text-[11px] font-medium text-[#2E717A] backdrop-blur-xs dark:border-[#80C5CD]/25 dark:bg-[#1B2933]/85 dark:text-[#80C5CD]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4295A1] dark:bg-[#80C5CD]" />
          Illustrative interface preview · Sample data
        </span>
      </div>

      {/* Laptop Mockup */}
      <div className="relative z-10 w-[92%] lg:w-[90%]">
        {/* Laptop Screen Frame */}
        <div className="rounded-t-[18px] border-[6px] border-[#1F313A] bg-white p-0 shadow-[0_24px_50px_-18px_rgba(24,58,66,0.22)] dark:border-[#0B1317] dark:bg-[#101A20] dark:shadow-[0_24px_50px_-18px_rgba(0,0,0,0.55)]">
          {/* Top camera notch */}
          <div className="flex h-3 items-center justify-center bg-[#1F313A] dark:bg-[#0B1317]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4295A1]/60" />
          </div>

          {/* App Window inside Laptop */}
          <div className="grid grid-cols-[96px_1fr] overflow-hidden rounded-b-[4px] bg-[#F7FAFA] dark:bg-[#101A20]">
            {/* Mini Sidebar */}
            <div className="border-r border-[#E5E7EB] bg-white p-2.5 dark:border-[#30434D] dark:bg-[#142129]">
              <div className="mb-3 flex items-center gap-1.5 px-1">
                <MedoraMark size={16} />
                <span className="font-display text-[11px] font-semibold text-[#222222] dark:text-[#F1F5F9]">
                  Medora
                </span>
              </div>

              <div className="space-y-1">
                {[
                  { icon: LayoutDashboard, label: 'Overview', active: true },
                  { icon: CalendarDays, label: 'Schedule', active: false },
                  { icon: Users, label: 'Patients', active: false },
                  { icon: Stethoscope, label: 'Doctors', active: false },
                  { icon: ClipboardList, label: 'Records', active: false },
                ].map(({ icon: Icon, label, active }) => (
                  <div
                    key={label}
                    className={`flex items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-[9.5px] font-medium ${
                      active
                        ? 'bg-[#DBEFED] text-[#28636C] dark:bg-[#4295A1]/20 dark:text-[#80C5CD]'
                        : 'text-[#71717A] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" strokeWidth={1.8} />
                    <span className="truncate">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Mini Main Content */}
            <div className="p-3 space-y-2.5">
              {/* Mini Topbar */}
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 dark:border-[#30434D]">
                <div>
                  <p className="font-display text-[11px] font-semibold text-[#222222] dark:text-[#F1F5F9]">
                    Today&apos;s Operations
                  </p>
                  <p className="text-[8.5px] text-[#71717A] dark:text-[#94A3B8]">
                    Sample daily snapshot
                  </p>
                </div>
                <div className="h-5 w-5 rounded-full bg-[#DBEFED] text-[8.5px] font-semibold text-[#28636C] flex items-center justify-center dark:bg-[#263640] dark:text-[#80C5CD]">
                  MD
                </div>
              </div>

              {/* Mini Stat Cards */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Appointments', value: '—', icon: CalendarDays },
                  { label: 'Patients', value: '—', icon: Users },
                  { label: 'Doctors', value: '—', icon: Stethoscope },
                ].map(({ label, value, icon: Icon }) => (
                  <div
                    key={label}
                    className="rounded-xl border border-[#CCE5E7] bg-[#DBEFED]/70 p-2 dark:border-[#30434D] dark:bg-[#1B2933]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[8px] font-medium text-[#71717A] dark:text-[#94A3B8] truncate">
                        {label}
                      </span>
                      <Icon
                        className="h-2.5 w-2.5 text-[#4295A1] dark:text-[#80C5CD]"
                        strokeWidth={2}
                      />
                    </div>
                    <p className="mt-1 font-display text-xs font-semibold text-[#222222] dark:text-[#F1F5F9]">
                      {value}
                    </p>
                    <div className="mt-1 h-1 w-8 rounded-full bg-[#4295A1]/30 dark:bg-[#80C5CD]/25" />
                  </div>
                ))}
              </div>

              {/* Mini Appointment Table */}
              <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white dark:border-[#30434D] dark:bg-[#1B2933]">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] px-2.5 py-1.5 dark:border-[#30434D]">
                  <span className="font-display text-[9.5px] font-semibold text-[#222222] dark:text-[#F1F5F9]">
                    Recent Appointments
                  </span>
                  <span className="text-[8px] font-medium text-[#4295A1] dark:text-[#80C5CD]">
                    Sample list
                  </span>
                </div>
                <div className="divide-y divide-[#E5E7EB]/80 dark:divide-[#30434D]/80">
                  {SAMPLE_ROWS.map((row) => (
                    <div
                      key={row.name}
                      className="grid grid-cols-[1.2fr_1fr_0.9fr_auto] items-center gap-1.5 px-2.5 py-1.5 text-[8.5px]"
                    >
                      <span className="font-medium text-[#222222] dark:text-[#F1F5F9] truncate">
                        {row.name}
                      </span>
                      <span className="text-[#71717A] dark:text-[#94A3B8] truncate">
                        {row.dept}
                      </span>
                      <span className="text-[#71717A] dark:text-[#94A3B8] whitespace-nowrap">
                        {row.time}
                      </span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[7.5px] font-medium ${
                          row.status === 'Confirmed'
                            ? 'bg-[#DBEFED] text-[#28636C] dark:bg-[#4295A1]/20 dark:text-[#80C5CD]'
                            : row.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Laptop Base */}
        <div className="relative -mx-[3%] h-3 rounded-b-xl bg-gradient-to-b from-[#D2DCE0] to-[#B4C3C9] shadow-[0_10px_20px_-8px_rgba(24,58,66,0.28)] dark:from-[#263640] dark:to-[#18252D]">
          <div className="mx-auto h-1 w-20 rounded-b-md bg-[#98ABB3]/80 dark:bg-[#30434D]" />
        </div>
      </div>

      {/* Overlapping Smartphone Mockup */}
      <div className="relative z-20 -mt-28 ml-auto mr-1 w-[132px] sm:w-[146px] rounded-[24px] border-[5px] border-[#1F313A] bg-white p-2 shadow-[0_24px_40px_-14px_rgba(24,58,66,0.3)] dark:border-[#0B1317] dark:bg-[#1B2933] dark:shadow-[0_24px_40px_-14px_rgba(0,0,0,0.65)]">
        {/* Speaker pill */}
        <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-[#E5E7EB] dark:bg-[#30434D]" />

        {/* Mobile Header */}
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <MedoraMark size={14} />
            <span className="font-display text-[9.5px] font-semibold text-[#222222] dark:text-[#F1F5F9]">
              Patient View
            </span>
          </div>
          <span className="h-2 w-2 rounded-full bg-[#4295A1] dark:bg-[#80C5CD]" />
        </div>

        {/* Mobile Next Appointment Card */}
        <div className="rounded-xl border border-[#CCE5E7] bg-[#DBEFED]/80 p-2 dark:border-[#30434D] dark:bg-[#263640]">
          <p className="text-[8px] font-medium text-[#2E717A] dark:text-[#80C5CD]">
            Next Visit
          </p>
          <p className="mt-0.5 font-display text-[10px] font-semibold text-[#222222] dark:text-[#F1F5F9]">
            General Checkup
          </p>
          <div className="mt-1.5 flex items-center gap-1 text-[8px] text-[#71717A] dark:text-[#94A3B8]">
            <Clock3 className="h-2.5 w-2.5 text-[#4295A1] dark:text-[#80C5CD]" />
            <span>10:30 AM</span>
          </div>
        </div>

        {/* Mobile Quick Items */}
        <div className="mt-2 space-y-1.5">
          {[
            { icon: CheckCircle2, label: 'Visit Confirmed' },
            { icon: Pill, label: 'Prescription Ready' },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F7FAFA] px-2 py-1.5 dark:border-[#30434D] dark:bg-[#142129]"
            >
              <Icon
                className="h-3 w-3 shrink-0 text-[#4295A1] dark:text-[#80C5CD]"
                strokeWidth={1.9}
              />
              <span className="truncate text-[8.5px] font-medium text-[#222222] dark:text-[#F1F5F9]">
                {label}
              </span>
            </div>
          ))}
        </div>

        {/* Home Indicator */}
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#D4D4D8] dark:bg-[#30434D]" />
      </div>
    </div>
  );
}
