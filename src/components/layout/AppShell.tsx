import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Layers,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { NAV_ITEMS, SECONDARY_NAV } from '../../lib/constants';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/Modal';

export function AppShell() {
  const { data, toggleTheme, signOut, storageNotice, dismissStorageNotice } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const user = data.auth.currentUser;
  const initials = (user?.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const activeNav = [...NAV_ITEMS, ...SECONDARY_NAV].find((item) =>
    location.pathname.startsWith(item.path)
  );

  const handleSignOut = () => {
    signOut();
    navigate('/login');
  };

  const renderNavLinks = (onItemClick?: () => void) => (
    <div className="flex flex-col h-full">
      <div className="h-14 px-5 flex items-center gap-2.5 border-b border-border shrink-0">
        <div className="w-8 h-8 rounded-control bg-primary text-white flex items-center justify-center">
          <Layers className="w-4 h-4" />
        </div>
        <div>
          <p className="text-sm font-bold text-ink leading-none">LifeOS</p>
          <p className="text-[11px] text-ink-muted mt-0.5">Personal Organizer</p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            onClick={onItemClick}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-control text-sm font-medium transition-colors ${isActive
                ? 'bg-primary-soft text-primary-ink'
                : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}

        <div className="pt-4 mt-4 border-t border-border space-y-1">
          {SECONDARY_NAV.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              onClick={onItemClick}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-control text-sm font-medium transition-colors ${isActive
                  ? 'bg-primary-soft text-primary-ink'
                  : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="p-3 border-t border-border shrink-0">
        <button
          type="button"
          onClick={() => {
            navigate('/profile');
            onItemClick?.();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-control hover:bg-surface-muted transition-colors text-left"
        >
          <div className="w-8 h-8 rounded-control bg-primary text-white text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-ink truncate">{user?.name}</p>
            <p className="text-[11px] text-ink-muted truncate">{user?.email}</p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg text-ink flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 bg-surface border-r border-border z-30">
        {renderNavLinks()}
      </aside>

      {/* Mobile Drawer */}
      <div
        className={`fixed inset-0 z-40 lg:hidden bg-slate-900/50 transition-all duration-300 ease-in-out motion-reduce:transition-none ${mobileMenuOpen ? 'visible opacity-100' : 'invisible opacity-0'
          }`}
        onClick={() => setMobileMenuOpen(false)}
      >
        <aside
          className={`fixed inset-y-0 left-0 w-64 bg-surface border-r border-border flex flex-col transition-transform duration-300 ease-in-out motion-reduce:transition-none ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="absolute top-3 right-3">
            <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation">
              <X className="w-4 h-4" />
            </Button>
          </div>
          {renderNavLinks(() => setMobileMenuOpen(false))}
        </aside>
      </div>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-14 bg-surface border-b border-border px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </Button>
            <p className="text-sm font-semibold text-ink truncate">
              {activeNav?.label || 'Dashboard'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle color theme">
              {data.settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setConfirmSignOut(true)}>
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="max-w-content mx-auto">
            {storageNotice && (
              <div
                role="status"
                className={`mb-4 px-4 py-3 rounded-card border flex items-start gap-2.5 text-xs ${storageNotice.kind === 'warning'
                  ? 'bg-warning-soft border-warning-border text-warning-ink'
                  : 'bg-info-soft border-info-border text-info-ink'
                  }`}
              >
                {storageNotice.kind === 'warning' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span className="flex-1 text-ink">{storageNotice.message}</span>
                <button
                  type="button"
                  onClick={dismissStorageNotice}
                  aria-label="Dismiss storage notice"
                  className="text-ink-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <Outlet />
          </div>
        </main>
        <ConfirmDialog
          isOpen={confirmSignOut}
          onClose={() => setConfirmSignOut(false)}
          onConfirm={handleSignOut}
          title="Sign out?"
          message="You’ll need to log in again to access your account."
          confirmLabel="Sign Out"
        />
      </div>
    </div>
  );
}
