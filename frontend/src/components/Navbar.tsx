import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { HeartHandshake, LogOut, User as UserIcon, Clock, ClipboardList, Moon, Sun, Menu, X, BriefcaseBusiness, House } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Navbar({ theme, onToggleTheme }: NavbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const closeMenu = () => setMobileMenuOpen(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-emerald-50 text-emerald-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-slate-900">Volunteer Connect</span>
            <span className="block text-[11px] font-medium text-slate-500">Community Impact Portal</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {user && (
            <>
              <NavLink to="/applications" className={linkClass}>
                <ClipboardList className="h-4 w-4" />
                My Applications
              </NavLink>
              <NavLink to="/hours" className={linkClass}>
                <Clock className="h-4 w-4" />
                Hours & Certificates
              </NavLink>
              <NavLink to="/profile" className={linkClass}>
                <UserIcon className="h-4 w-4" />
                Profile
              </NavLink>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-pressed={theme === 'dark'}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {user ? (
            <div className="hidden items-center gap-3 md:flex">
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.name}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden sm:inline">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="hidden rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 sm:inline-flex"
              >
                Join as Volunteer
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>

    {mobileMenuOpen && (
      <div className="fixed inset-0 z-50 md:hidden">
        <button type="button" className="absolute inset-0 bg-slate-950/50" onClick={closeMenu} aria-label="Close navigation menu" />
        <aside className="absolute right-0 top-0 flex h-full w-[min(86vw,340px)] flex-col bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <span className="font-bold text-slate-900">Menu</span>
            <button type="button" onClick={closeMenu} className="grid h-10 w-10 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Close navigation menu"><X className="h-5 w-5" /></button>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            <NavLink to="/" onClick={closeMenu} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium text-slate-700 hover:bg-slate-100"><House className="h-5 w-5" />Opportunities</NavLink>
            {user ? (
              <>
                <NavLink to="/applications" onClick={closeMenu} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium text-slate-700 hover:bg-slate-100"><ClipboardList className="h-5 w-5" />My Applications</NavLink>
                <NavLink to="/hours" onClick={closeMenu} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium text-slate-700 hover:bg-slate-100"><Clock className="h-5 w-5" />Hours &amp; Certificates</NavLink>
                <NavLink to="/profile" onClick={closeMenu} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium text-slate-700 hover:bg-slate-100"><UserIcon className="h-5 w-5" />Profile</NavLink>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={closeMenu} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium text-slate-700 hover:bg-slate-100"><UserIcon className="h-5 w-5" />Sign in</NavLink>
                <NavLink to="/register" onClick={closeMenu} className="flex min-h-12 items-center rounded-xl bg-emerald-600 px-3 font-semibold text-white">Join as Volunteer</NavLink>
              </>
            )}
          </nav>
          {user && <div className="border-t border-slate-200 p-3"><button type="button" onClick={() => void handleLogout()} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 font-medium text-rose-600 hover:bg-rose-50"><LogOut className="h-5 w-5" />Sign out</button></div>}
        </aside>
      </div>
    )}

    <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Mobile navigation">
      <NavLink to="/" className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${isActive ? 'text-emerald-700' : 'text-slate-500'}`}><BriefcaseBusiness className="h-5 w-5" />Explore</NavLink>
      {user ? (
        <>
          <NavLink to="/applications" className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${isActive ? 'text-emerald-700' : 'text-slate-500'}`}><ClipboardList className="h-5 w-5" />Applications</NavLink>
          <NavLink to="/hours" className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${isActive ? 'text-emerald-700' : 'text-slate-500'}`}><Clock className="h-5 w-5" />Hours</NavLink>
          <NavLink to="/profile" className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${isActive ? 'text-emerald-700' : 'text-slate-500'}`}><UserIcon className="h-5 w-5" />Profile</NavLink>
        </>
      ) : (
        <>
          <NavLink to="/login" className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${isActive ? 'text-emerald-700' : 'text-slate-500'}`}><UserIcon className="h-5 w-5" />Sign in</NavLink>
          <NavLink to="/about" className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${isActive ? 'text-emerald-700' : 'text-slate-500'}`}><HeartHandshake className="h-5 w-5" />About</NavLink>
          <NavLink to="/help" className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${isActive ? 'text-emerald-700' : 'text-slate-500'}`}><Menu className="h-5 w-5" />Support</NavLink>
        </>
      )}
    </nav>
    </>
  );
}
