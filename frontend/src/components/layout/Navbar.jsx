import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Menu } from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';
import { getRoleLabel } from '../../utils/roleConfig';
import { getUserDisplayName, getUserInitials } from '../../utils/format';

export default function Navbar({
  user,
  pageTitle,
  onMenuClick,
  onLogout,
  loggingOut = false,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const displayName = getUserDisplayName(user);
  const initials = getUserInitials(user);
  const roleLabel = getRoleLabel(user?.role);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <header className="no-print sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8 dark:border-[#30434D] dark:bg-[#142129]/95">
      {/* Left: mobile menu toggle + title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#222222] hover:bg-[#F4F4F5] lg:hidden dark:border-[#30434D] dark:bg-[#1B2933] dark:text-[#F1F5F9] dark:hover:bg-[#263640] cursor-pointer"
        >
          <Menu className="h-5 w-5" strokeWidth={1.8} />
        </button>

        <div className="min-w-0">
          <h1 className="truncate font-display text-lg font-semibold tracking-tight text-[#222222] dark:text-[#F1F5F9]">
            {pageTitle || 'Dashboard'}
          </h1>
        </div>
      </div>

      {/* Right: Theme Toggle + User Profile */}
      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
        <ThemeToggle />

        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="inline-flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white py-1.5 pl-1.5 pr-2.5 hover:bg-[#F4F4F5] dark:border-[#30434D] dark:bg-[#1B2933] dark:hover:bg-[#263640] cursor-pointer"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DBEFED] font-display text-xs font-semibold text-[#28636C] dark:bg-[#4295A1]/25 dark:text-[#80C5CD]">
              {initials}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block max-w-[140px] truncate text-sm font-medium leading-tight text-[#222222] dark:text-[#F1F5F9]">
                {displayName}
              </span>
              <span className="block text-[11px] leading-tight text-[#71717A] dark:text-[#94A3B8]">
                {roleLabel}
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#71717A] transition-transform dark:text-[#94A3B8] ${
                menuOpen ? 'rotate-180' : ''
              }`}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-lg dark:border-[#30434D] dark:bg-[#1B2933]"
            >
              <div className="border-b border-[#E5E7EB] px-4 py-3 dark:border-[#30434D]">
                <p className="truncate text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
                  {displayName}
                </p>
                <p className="truncate text-xs text-[#71717A] dark:text-[#94A3B8]">
                  @{user?.username || 'user'} · {roleLabel}
                </p>
                {user?.email && (
                  <p className="mt-0.5 truncate text-xs text-[#71717A] dark:text-[#94A3B8]">
                    {user.email}
                  </p>
                )}
              </div>

              <div className="p-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-60 dark:text-rose-300 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
