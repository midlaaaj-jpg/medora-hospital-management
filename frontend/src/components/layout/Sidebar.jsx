import { NavLink } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import MedoraLogo from '../common/MedoraLogo';
import { getRoleLabel, ROLE_NAV_ITEMS } from '../../utils/roleConfig';

export default function Sidebar({
  role,
  isOpen,
  onClose,
  onLogout,
  loggingOut = false,
}) {
  const navItems = ROLE_NAV_ITEMS[role] || [];
  const roleLabel = getRoleLabel(role);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#142129]">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E5E7EB] px-5 dark:border-[#30434D]">
        <MedoraLogo size="md" showSubtitle />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#222222] lg:hidden dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#F1F5F9] cursor-pointer"
        >
          <X className="h-5 w-5" strokeWidth={1.8} />
        </button>
      </div>

      {/* Role indicator pill */}
      <div className="px-4 pt-5 pb-2">
        <div className="flex items-center gap-2 rounded-xl border border-[#CCE5E7]/80 bg-[#DBEFED]/55 px-3 py-2 dark:border-[#30434D] dark:bg-[#1B2933]">
          <span
            className="h-2 w-2 rounded-full bg-[#4295A1] dark:bg-[#80C5CD]"
            aria-hidden="true"
          />
          <span className="text-xs font-medium text-[#28636C] dark:text-[#80C5CD]">
            {roleLabel} Workspace
          </span>
        </div>
      </div>

      {/* Navigation items */}
      <nav
        aria-label="Main navigation"
        className="flex-1 overflow-y-auto medora-scroll px-3 py-3 space-y-1"
      >
        {navItems.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onClose}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                isActive
                  ? 'bg-[#DBEFED] text-[#225A63] dark:bg-[#4295A1]/20 dark:text-[#80C5CD]'
                  : 'text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#222222] dark:text-[#94A3B8] dark:hover:bg-[#1B2933] dark:hover:text-[#F1F5F9]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#4295A1] dark:bg-[#80C5CD]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive
                      ? 'text-[#4295A1] dark:text-[#80C5CD]'
                      : 'text-[#71717A] group-hover:text-[#222222] dark:text-[#94A3B8] dark:group-hover:text-[#F1F5F9]'
                  }`}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer Logout */}
      <div className="shrink-0 border-t border-[#E5E7EB] p-3 dark:border-[#30434D]">
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#71717A] hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 dark:text-[#94A3B8] dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
          <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[256px] lg:border-r lg:border-[#E5E7EB] dark:lg:border-[#30434D]">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div
          className="no-print fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#101A20]/45 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full w-[272px] max-w-[85vw] border-r border-[#E5E7EB] shadow-xl dark:border-[#30434D]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
