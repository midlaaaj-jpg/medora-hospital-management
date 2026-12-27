import MedoraLogo from '../common/MedoraLogo';
import ThemeToggle from '../common/ThemeToggle';
import DeviceMockup from './DeviceMockup';

const CURRENT_YEAR = new Date().getFullYear();

export default function AuthLayout({
  children,
  align = 'center', // 'center' for login, 'top' for scrollable registration
  formMaxWidth = 'max-w-[420px]',
}) {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white dark:bg-[#101A20]">
      <div className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-2">
        {/* Left Brand Section — Soft Mint Panel with Large Curved Right Corners */}
        <section
          aria-label="Medora overview"
          className="relative hidden overflow-hidden bg-[#DBEFED] px-10 py-9 lg:flex lg:flex-col lg:justify-between lg:rounded-r-[44px] xl:px-14 xl:py-11 dark:bg-[#142129]"
        >
          {/* Oversized Subtle Curved Background Shapes */}
          <svg
            aria-hidden="true"
            viewBox="0 0 640 860"
            fill="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
          >
            <circle
              cx="560"
              cy="120"
              r="240"
              className="fill-[#CCE5E7]/75 dark:fill-[#1B2D37]/80"
            />
            <circle
              cx="-40"
              cy="760"
              r="280"
              className="fill-[#CCE5E7]/70 dark:fill-[#1B2D37]/75"
            />
            <path
              d="M120 860C180 650 420 560 660 600V860H120Z"
              className="fill-[#FFFFFF]/35 dark:fill-[#4295A1]/8"
            />
          </svg>

          {/* Top Medora Logo Pill */}
          <div className="relative z-10">
            <MedoraLogo variant="pill" size="md" />
          </div>

          {/* Copy + Device Mockup */}
          <div className="relative z-10 my-auto py-8">
            <h2 className="font-display text-[32px] xl:text-[36px] font-semibold leading-[1.18] tracking-tight text-[#222222] dark:text-[#F1F5F9]">
              Stay on Top of Every Detail
            </h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#4B5F66] dark:text-[#94A3B8]">
              From appointments to patient records, Medora gives you a clear view
              of daily hospital operations.
            </p>

            <div className="mt-8">
              <DeviceMockup />
            </div>
          </div>

          {/* Bottom Copyright */}
          <div className="relative z-10 flex items-center justify-between gap-4 text-xs text-[#546B73] dark:text-[#94A3B8]">
            <span>© {CURRENT_YEAR} Medora — Hospital Management System.</span>
            <span className="hidden xl:inline">Connecting care. Simplifying healthcare.</span>
          </div>
        </section>

        {/* Right Form Section — Clean White / Dark Surface */}
        <section className="relative flex min-h-screen flex-col bg-white dark:bg-[#101A20]">
          {/* Top bar with mobile brand pill and Theme Toggle */}
          <header className="flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-6 lg:justify-end">
            <div className="lg:hidden">
              <MedoraLogo variant="pill" size="sm" />
            </div>
            <ThemeToggle />
          </header>

          {/* Mobile / Tablet Compact Mint Banner */}
          <div className="mx-5 mt-5 rounded-2xl border border-[#CCE5E7] bg-[#DBEFED] px-5 py-4 sm:mx-8 lg:hidden dark:border-[#30434D] dark:bg-[#142129]">
            <p className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
              Stay on Top of Every Detail
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#4B5F66] dark:text-[#94A3B8]">
              Connecting care. Simplifying healthcare.
            </p>
          </div>

          {/* Form Container */}
          <main
            className={`flex flex-1 flex-col px-6 py-8 sm:px-10 lg:px-14 ${
              align === 'center' ? 'justify-center' : 'justify-start lg:py-8'
            }`}
          >
            <div className={`mx-auto w-full ${formMaxWidth}`}>{children}</div>
          </main>

          {/* Mobile Copyright Footer */}
          <footer className="px-6 pb-6 text-center text-xs text-[#71717A] lg:hidden dark:text-[#94A3B8]">
            © {CURRENT_YEAR} Medora — Hospital Management System
          </footer>
        </section>
      </div>
    </div>
  );
}
