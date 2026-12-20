import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock3,
  ClipboardList,
  Eye,
  FileText,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Phone,
  Moon,
  Search,
  RefreshCw,
  Settings,
  Sun,
  Sparkles,
  Tags,
  Trash2,
  Users,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  X,
} from 'lucide-react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { adminClient } from '../api/adminClient';

type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: 'admin_manager';
  avatar_url?: string | null;
  preferences?: { theme?: 'light' | 'dark' };
};

type DashboardPayload = {
  stats: Record<string, { value: number; change_percent: number | null }>;
  charts: {
    registrations_overview: Array<{ month: string; volunteers: number }>;
    applications_overview: Array<{ month: string; pending: number; approved: number; rejected: number }>;
    monthly_activities: Array<{ month: string; participations: number; hours: number }>;
    categories_distribution: Array<{ name: string; value: number }>;
  };
  recent_activities: {
    volunteers: Array<{ id: number; name: string; email: string; created_at: string }>;
    applications: Array<{ id: number; status: string; user?: { name: string }; opportunity?: { title: string }; created_at: string }>;
    opportunities: Array<{ id: number; title: string; status: string; organization?: { name: string } }>;
    status_changes: Array<{ id: number; action: string; created_at: string; user?: { name: string } }>;
  };
};

const navigation = [
  { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
  { label: 'Volunteers', path: '/admin/volunteers', icon: Users },
  { label: 'Organizations', path: '/admin/organizations', icon: Building2 },
  { label: 'Opportunities', path: '/admin/opportunities', icon: BriefcaseBusiness },
  { label: 'Categories', path: '/admin/categories', icon: Tags },
  { label: 'Applications', path: '/admin/applications', icon: ClipboardList },
  { label: 'Activities', path: '/admin/activities', icon: Activity },
  { label: 'Notifications', path: '/admin/notifications', icon: Bell },
  { label: 'Reports & Analytics', path: '/admin/reports', icon: ChartNoAxesCombined },
  { label: 'Settings', path: '/admin/settings', icon: Settings },
];

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string; errors?: Record<string, string[] | string> } } }).response;
    const data = response?.data;
    if (data?.errors) {
      const messages = Object.values(data.errors).flatMap((value) => Array.isArray(value) ? value : [value]);
      if (messages.length) return messages.join(' ');
    }
    if (data?.message) return data.message;
  }
  return 'Something went wrong. Please try again.';
}

async function exportReport(from: string, to: string) {
  const { data } = await adminClient.get('/admin/reports/export', {
    params: { type: 'volunteers', from: from || undefined, to: to || undefined },
    responseType: 'blob',
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'volunteerhub-volunteers-report.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export function AdminPortal() {
  const location = useLocation();
  const isLoginPage = location.pathname === '/admin/login';
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(!isLoginPage && Boolean(localStorage.getItem('vms_admin_token')));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('vms_admin_sidebar_collapsed') === 'true');

  useEffect(() => {
    document.documentElement.classList.add('admin-portal-scrollbar-hidden');
    document.body.classList.add('admin-portal-scrollbar-hidden');

    return () => {
      document.documentElement.classList.remove('admin-portal-scrollbar-hidden');
      document.body.classList.remove('admin-portal-scrollbar-hidden');
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('vms_admin_token');
    if (!token || isLoginPage) {
      setChecking(false);
      return;
    }

    adminClient.get<{ user: AdminUser }>('/admin/auth/me')
      .then(({ data }) => setAdmin(data.user))
      .catch(() => {
        localStorage.removeItem('vms_admin_token');
        setAdmin(null);
      })
      .finally(() => setChecking(false));
  }, [isLoginPage]);

  const signOut = async () => {
    try {
      await adminClient.post('/admin/auth/logout');
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    } finally {
      localStorage.removeItem('vms_admin_token');
      setAdmin(null);
    }
  };

  const toggleTheme = async () => {
    const theme = admin?.preferences?.theme === 'dark' ? 'light' : 'dark';
    try {
      const { data } = await adminClient.put<{ data: AdminUser }>('/admin/profile', {
        preferences: { theme },
      });
      setAdmin(data.data);
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    }
  };

  const toggleSidebar = () => {
    setSidebarCollapsed((collapsed) => {
      localStorage.setItem('vms_admin_sidebar_collapsed', String(!collapsed));
      return !collapsed;
    });
  };

  if (isLoginPage) {
    return <AdminLogin onLogin={setAdmin} />;
  }

  if (checking) {
    return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">Checking administrator session…</div>;
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-800 ${admin.preferences?.theme === 'dark' ? 'admin-dark' : ''}`}>
      <style>{`
        .admin-dark { background: #0b1220; color: #e2e8f0; }
        .admin-dark .bg-white { background-color: #111827 !important; }
        .admin-dark .bg-slate-50 { background-color: #0b1220 !important; }
        .admin-dark header { background-color: rgba(17, 24, 39, 0.9); border-color: #263449; }
        .admin-dark .border-slate-200, .admin-dark .border-slate-100 { border-color: #263449 !important; }
        .admin-dark .divide-slate-100 > :not(:first-child) { border-color: #263449 !important; }
        .admin-dark .text-slate-900, .admin-dark .text-slate-800 { color: #f1f5f9 !important; }
        .admin-dark .text-slate-700, .admin-dark .text-slate-600 { color: #cbd5e1 !important; }
        .admin-dark .text-slate-500, .admin-dark .text-slate-400 { color: #94a3b8 !important; }
        .admin-dark input, .admin-dark select { background-color: #0f172a; color: #e2e8f0; }
        .admin-dark thead, .admin-dark .hover\\:bg-slate-50\\/70:hover { background-color: #172235 !important; }
        .admin-dark .admin-hero-primary { background-color: #fff !important; color: #0f172a !important; }
      `}</style>
      {mobileMenuOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#0b1220] text-slate-300 transition-all duration-300 lg:translate-x-0 ${sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'} ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className={`flex h-20 items-center justify-between border-b border-white/[0.07] px-5 ${sidebarCollapsed ? 'lg:justify-center lg:px-3' : ''}`}>
          <Link to="/admin" className="flex min-w-0 items-center gap-3 text-white">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-400 to-blue-700 text-lg font-bold shadow-lg shadow-blue-950/50">V</span>
            <span className={sidebarCollapsed ? 'text-lg font-semibold tracking-tight lg:hidden' : 'text-lg font-semibold tracking-tight'}>Volunteer<span className="text-blue-400">Hub</span></span>
          </Link>
          <button className="rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-white lg:hidden" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className={`px-5 pt-7 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Workspace</div>
        <nav className="admin-sidebar-navigation mt-4 flex-1 space-y-1 overflow-y-auto px-3">
          {navigation.map(({ label, path, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              onClick={() => setMobileMenuOpen(false)}
              title={sidebarCollapsed ? label : undefined}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-all ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''} ${location.pathname === path || (path !== '/admin' && location.pathname.startsWith(path)) ? 'bg-blue-500/15 font-semibold text-blue-300 ring-1 ring-inset ring-blue-400/20 before:absolute before:bottom-2 before:left-0 before:top-2 before:w-[3px] before:rounded-full before:bg-blue-400' : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'}`}
            >
              <Icon size={18} strokeWidth={1.8} className={location.pathname === path || (path !== '/admin' && location.pathname.startsWith(path)) ? 'text-blue-300' : 'text-slate-500 transition group-hover:text-slate-200'} />
              <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/[0.07] p-3">
          <div className={`mb-3 flex items-center gap-3 rounded-xl bg-white/[0.04] p-3 ${sidebarCollapsed ? 'lg:justify-center lg:p-2' : ''}`} title={sidebarCollapsed ? `${admin.name} · Admin Manager` : undefined}>
            {admin.avatar_url
              ? <img src={admin.avatar_url} alt="" className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/10" />
              : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-400/30 to-indigo-500/30 font-semibold text-blue-200 ring-1 ring-white/10">{admin.name.slice(0, 1).toUpperCase()}</span>}
            <div className={`min-w-0 flex-1 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
              <div className="truncate text-sm font-medium text-white">{admin.name}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">Admin Manager</div>
            </div>
          </div>
          <button onClick={() => void signOut()} title={sidebarCollapsed ? 'Sign out' : undefined} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300 ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''}`}>
            <LogOut size={18} /> <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Sign out</span>
          </button>
        </div>
      </aside>

      <div className={`min-h-screen transition-[padding] duration-300 ${sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-20 flex h-[72px] items-center gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7">
          <button aria-label="Open navigation" className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 lg:hidden" onClick={() => setMobileMenuOpen(true)}>
            <Menu size={20} />
          </button>
          <button aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={toggleSidebar} className="hidden rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:inline-flex">
            {sidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
          <div className="hidden items-center gap-2 text-[13px] text-slate-400 sm:flex">
            <span className="font-medium text-slate-400">Workspace</span><ChevronRight size={14} /><span className="font-semibold text-slate-700">{navigation.find((item) => item.path === location.pathname)?.label ?? 'Management'}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => void toggleTheme()} className="rounded-xl border border-slate-200/80 p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" aria-label="Toggle color theme">
              {admin.preferences?.theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <Link to="/admin/notifications" className="relative rounded-xl border border-slate-200/80 p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" aria-label="Notifications">
              <Bell size={19} />
            </Link>
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <div className="hidden items-center gap-2 sm:flex">
              {admin.avatar_url ? <img src={admin.avatar_url} alt="" className="h-9 w-9 rounded-xl object-cover ring-1 ring-slate-200" /> : <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">{admin.name.slice(0, 1).toUpperCase()}</span>}
              <div className="text-left leading-tight">
                <div className="text-[13px] font-semibold text-slate-800">{admin.name}</div>
                <div className="mt-1 text-[11px] text-slate-400">Administrator</div>
              </div>
              <ChevronDown size={15} className="ml-1 text-slate-400" />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-7 sm:py-8 xl:px-10">
          <Routes>
            <Route index element={<AdminDashboard admin={admin} />} />
            <Route path="login" element={<Navigate to="/admin" replace />} />
            <Route path=":section" element={<AdminSection admin={admin} onAdminUpdate={setAdmin} />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function AdminLogin({ onLogin }: { onLogin: (admin: AdminUser) => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await adminClient.post<{ token: string; user: AdminUser }>('/admin/auth/login', { email, password });
      if (data.user.role !== 'admin_manager') {
        throw new Error('This account is not an Admin Manager.');
      }
      localStorage.setItem('vms_admin_token', data.token);
      onLogin(data.user);
      const destination = (location.state as { from?: string } | null)?.from ?? '/admin';
      navigate(destination, { replace: true });
    } catch (loginError) {
      setError(loginError instanceof Error && !('response' in loginError) ? loginError.message : getErrorMessage(loginError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      <div className="hidden flex-1 flex-col justify-between bg-slate-950 p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-3 text-xl font-semibold">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 font-bold">V</span>
          Volunteer<span className="text-blue-400">Hub</span>
        </Link>
        <div className="max-w-xl pb-16">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-xs font-medium text-blue-300">ADMIN MANAGER PORTAL</div>
          <h1 className="text-5xl font-semibold leading-tight tracking-tight">Create lasting impact, together.</h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-slate-400">Manage volunteers, organizations, and meaningful opportunities from one secure workspace.</p>
        </div>
        <div className="text-sm text-slate-500">VolunteerHub · Administration</div>
      </div>
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-md">
          <Link to="/" className="mb-12 flex items-center gap-3 text-xl font-semibold text-slate-900 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 font-bold text-white">V</span> VolunteerHub
          </Link>
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">Welcome back</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">Admin sign in</h2>
          <p className="mt-2 text-sm text-slate-500">Use your Admin Manager credentials to continue.</p>
          {error && <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <label className="mt-8 block text-sm font-medium text-slate-700">Email address
            <input autoComplete="username" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" placeholder="admin@example.com" />
          </label>
          <label className="mt-5 block text-sm font-medium text-slate-700">Password
            <input autoComplete="current-password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" placeholder="Enter your password" />
          </label>
          <button disabled={submitting} className="mt-7 w-full rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">
            {submitting ? 'Signing in…' : 'Sign in securely'}
          </button>
          <p className="mt-6 text-center text-xs leading-5 text-slate-400">Administrator access is provisioned securely. Public registration is disabled.</p>
        </form>
      </div>
    </div>
  );
}

function AdminDashboard({ admin }: { admin: AdminUser }) {
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminClient.get<{ data: DashboardPayload }>('/admin/dashboard')
      .then(({ data }) => setDashboard(data.data))
      .catch((requestError: unknown) => setError(getErrorMessage(requestError)));
  }, []);

  if (error) return <ErrorPanel message={error} />;
  if (!dashboard) return <LoadingPanel />;

  const statCards = [
    { key: 'total_volunteers', label: 'Total volunteers', icon: Users, tone: 'blue', href: '/admin/volunteers', note: 'Community members' },
    { key: 'active_volunteers', label: 'Active volunteers', icon: Activity, tone: 'green', href: '/admin/volunteers', note: 'Ready to participate' },
    { key: 'total_organizations', label: 'Organizations', icon: Building2, tone: 'violet', href: '/admin/organizations', note: 'Community partners' },
    { key: 'published_opportunities', label: 'Published opportunities', icon: BriefcaseBusiness, tone: 'amber', href: '/admin/opportunities', note: 'Open for applications' },
    { key: 'pending_applications', label: 'Pending applications', icon: ClipboardList, tone: 'rose', href: '/admin/applications', note: 'Waiting for review' },
    { key: 'approved_applications', label: 'Approved applications', icon: ChartNoAxesCombined, tone: 'cyan', href: '/admin/applications', note: 'Accepted volunteers' },
  ];

  const iconTone: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600 ring-blue-100',
    green: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    violet: 'bg-violet-50 text-violet-600 ring-violet-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
    rose: 'bg-rose-50 text-rose-600 ring-rose-100',
    cyan: 'bg-cyan-50 text-cyan-600 ring-cyan-100',
  };
  const today = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());

  return (
    <div className="space-y-8">
      <section className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-[#101a31] via-[#142448] to-[#1d4ed8] px-6 py-7 text-white shadow-xl shadow-blue-950/10 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-14 -top-32 -z-10 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-2 -top-20 -z-10 h-56 w-56 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute bottom-[-8rem] right-1/4 -z-10 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/20 bg-white/[0.08] px-3 py-1.5 text-[11px] font-semibold tracking-wide text-blue-100">
              <Sparkles size={13} className="text-cyan-200" /> VOLUNTEERHUB OVERVIEW
            </div>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">Welcome back, {admin.name.split(' ')[0]}</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/75 sm:text-base">Here’s what’s happening across your volunteer community. Let’s make today meaningful.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <span className="text-xs font-medium text-blue-100/70">{today}</span>
            <Link to="/admin/opportunities" className="admin-hero-primary inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-lg shadow-slate-950/10 transition hover:-translate-y-0.5 hover:bg-blue-50">
              <Plus size={17} /> Create opportunity
            </Link>
            <Link to="/admin/applications" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.08] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.14]">
              <ClipboardList size={17} /> Review applications
            </Link>
            <Link to="/admin/organizations" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.08] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.14]">
              <Building2 size={17} /> Add organization
            </Link>
          </div>
        </div>
      </section>
      <div className="flex items-center justify-between">
        <div><h2 className="text-lg font-semibold tracking-tight text-slate-900">At a glance</h2><p className="mt-1 text-xs text-slate-400">Live statistics from your platform</p></div>
        <Link to="/admin/reports" className="text-xs font-semibold text-blue-600 transition hover:text-blue-700">View reports <span aria-hidden="true">→</span></Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {statCards.map(({ key, label, icon: Icon, tone, href, note }) => {
          const item = dashboard.stats[key] ?? { value: 0, change_percent: null };
          return (
            <Link key={key} to={href} className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-900/[0.06]">
              <div className="flex items-start justify-between gap-3">
                <div className={`grid h-11 w-11 place-items-center rounded-2xl ring-1 ${iconTone[tone]}`}><Icon size={20} strokeWidth={1.9} /></div>
                {item.change_percent !== null
                  ? <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[10px] font-bold ${item.change_percent >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{item.change_percent >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(item.change_percent)}%</span>
                  : <span className="rounded-full bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-400">Live</span>}
              </div>
              <div className="mt-5 text-[30px] font-semibold leading-none tracking-tight text-slate-900">{item.value.toLocaleString()}</div>
              <div className="mt-2 text-[13px] font-medium text-slate-700">{label}</div>
              <div className="mt-1 text-[11px] text-slate-400">{note}</div>
              <div className="pointer-events-none absolute -bottom-8 -right-6 h-24 w-24 rounded-full bg-gradient-to-br from-slate-50 to-transparent opacity-0 transition group-hover:opacity-100" />
            </Link>
          );
        })}
      </div>
      <div className="grid gap-5 2xl:grid-cols-2">
        <ChartCard title="Volunteer registration overview" subtitle="New volunteers · last 6 months">
          <LineChart data={dashboard.charts.registrations_overview.map((item) => ({ label: item.month, value: item.volunteers }))} color="#2563eb" />
        </ChartCard>
        <ChartCard title="Applications overview" subtitle="Submissions by status · last 6 months">
          <StackedChart data={dashboard.charts.applications_overview} />
        </ChartCard>
        <ChartCard title="Monthly volunteer activities" subtitle="Participation and recorded hours">
          <BarChart data={dashboard.charts.monthly_activities.map((item) => ({ label: item.month, value: item.hours }))} />
        </ChartCard>
        <ChartCard title="Opportunity categories" subtitle="Published and planned opportunities">
          <CategoryChart data={dashboard.charts.categories_distribution} />
        </ChartCard>
      </div>
      <div className="flex items-center justify-between">
        <div><h2 className="text-lg font-semibold tracking-tight text-slate-900">Community activity</h2><p className="mt-1 text-xs text-slate-400">The latest updates from your team</p></div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live updates</span>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <RecentCard title="New volunteers" to="/admin/volunteers">
          {dashboard.recent_activities.volunteers.map((item) => <RecentRow key={item.id} title={item.name} subtitle={item.email} date={item.created_at} />)}
        </RecentCard>
        <RecentCard title="Latest applications" to="/admin/applications">
          {dashboard.recent_activities.applications.map((item) => <RecentRow key={item.id} title={item.user?.name ?? 'Volunteer'} subtitle={item.opportunity?.title ?? 'Opportunity'} date={item.created_at} badge={item.status} />)}
        </RecentCard>
        <RecentCard title="Recent opportunities" to="/admin/opportunities">
          {dashboard.recent_activities.opportunities.map((item) => <RecentRow key={item.id} title={item.title} subtitle={item.organization?.name ?? 'Organization'} badge={item.status} />)}
        </RecentCard>
        <RecentCard title="Recent status changes" to="/admin/applications">
          {dashboard.recent_activities.status_changes.map((item) => <RecentRow key={item.id} title={item.action.replaceAll('.', ' ')} subtitle={item.user?.name ?? 'System'} date={item.created_at} />)}
        </RecentCard>
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="mb-5"><h2 className="font-semibold text-slate-900">{title}</h2><p className="mt-1 text-xs text-slate-400">{subtitle}</p></div>
    {children}
  </section>;
}

function LineChart({ data, color }: { data: Array<{ label: string; value: number }>; color: string }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  const points = data.map((item, index) => `${data.length <= 1 ? 50 : 8 + (index * 84) / (data.length - 1)},${86 - (item.value / max) * 70}`).join(' ');
  return <div className="h-52">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-40 w-full overflow-visible">
      {[16, 39, 62, 85].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="1 2" vectorEffect="non-scaling-stroke" />)}
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((item, index) => <circle key={item.label} cx={data.length <= 1 ? 50 : 8 + (index * 84) / (data.length - 1)} cy={86 - (item.value / max) * 70} r="1.8" fill={color} vectorEffect="non-scaling-stroke" />)}
    </svg>
    <ChartLabels labels={data.map((item) => item.label)} />
  </div>;
}

function StackedChart({ data }: { data: DashboardPayload['charts']['applications_overview'] }) {
  const max = Math.max(1, ...data.map((item) => item.pending + item.approved + item.rejected));
  return <div className="flex h-52 items-end gap-3 border-b border-slate-100 px-1 pb-0">
    {data.map((item) => <div key={item.month} className="flex h-full flex-1 flex-col justify-end">
      <div className="flex min-h-1 flex-col justify-end overflow-hidden rounded-t-md">
        <div className="bg-red-400" style={{ height: `${(item.rejected / max) * 130}px` }} />
        <div className="bg-green-500" style={{ height: `${(item.approved / max) * 130}px` }} />
        <div className="bg-blue-500" style={{ height: `${(item.pending / max) * 130}px` }} />
      </div>
      <div className="mt-2 truncate text-center text-[10px] text-slate-400">{item.month.split(' ')[0]}</div>
    </div>)}
  </div>;
}

function BarChart({ data }: { data: Array<{ label: string; value: number }> }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return <div className="flex h-52 items-end gap-3 border-b border-slate-100 px-1">
    {data.map((item) => <div key={item.label} className="flex h-full flex-1 flex-col justify-end">
      <div className="mx-auto w-full max-w-10 rounded-t-md bg-blue-500 transition hover:bg-blue-600" style={{ height: `${Math.max(3, (item.value / max) * 145)}px` }} title={`${item.value} hours`} />
      <div className="mt-2 truncate text-center text-[10px] text-slate-400">{item.label.split(' ')[0]}</div>
    </div>)}
  </div>;
}

function CategoryChart({ data }: { data: DashboardPayload['charts']['categories_distribution'] }) {
  const colors = ['bg-blue-500', 'bg-green-500', 'bg-amber-400', 'bg-violet-500', 'bg-rose-400'];
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return <div className="space-y-4 py-1">
    {data.length === 0 && <p className="py-12 text-center text-sm text-slate-400">No opportunity categories yet.</p>}
    {data.slice(0, 6).map((item, index) => <div key={item.name}>
      <div className="mb-1.5 flex justify-between text-xs"><span className="font-medium text-slate-600">{item.name}</span><span className="text-slate-400">{item.value}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${colors[index % colors.length]}`} style={{ width: `${total ? (item.value / total) * 100 : 0}%` }} /></div>
    </div>)}
  </div>;
}

function ChartLabels({ labels }: { labels: string[] }) {
  return <div className="flex justify-between gap-2 text-[10px] text-slate-400">{labels.map((label) => <span className="truncate" key={label}>{label.split(' ')[0]}</span>)}</div>;
}

function RecentCard({ title, to, children }: { title: string; to: string; children: ReactNode }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold text-slate-900">{title}</h2><Link to={to} className="text-xs font-semibold text-blue-600 hover:text-blue-700">View all</Link></div>
    <div className="divide-y divide-slate-100">{children}</div>
  </section>;
}

function RecentRow({ title, subtitle, date, badge }: { title: string; subtitle: string; date?: string; badge?: string }) {
  return <div className="flex items-center justify-between gap-3 py-3">
    <div className="min-w-0"><div className="truncate text-sm font-medium text-slate-800">{title}</div><div className="truncate text-xs text-slate-400">{subtitle}</div></div>
    {badge ? <StatusBadge status={badge} /> : date ? <span className="shrink-0 text-[10px] text-slate-400">{new Date(date).toLocaleDateString()}</span> : null}
  </div>;
}

const sections: Record<string, { title: string; endpoint: string; icon: typeof Users; columns: Array<{ key: string; label: string }>; search?: boolean }> = {
  volunteers: { title: 'Volunteers', endpoint: '/admin/volunteers', icon: Users, search: true, columns: [{ key: 'name', label: 'Volunteer' }, { key: 'email', label: 'Email' }, { key: 'city', label: 'Location' }, { key: 'applications_count', label: 'Applications' }, { key: 'status', label: 'Status' }] },
  organizations: { title: 'Organizations', endpoint: '/admin/organizations', icon: Building2, search: true, columns: [{ key: 'name', label: 'Organization' }, { key: 'contact_email', label: 'Email' }, { key: 'city', label: 'Location' }, { key: 'opportunities_count', label: 'Opportunities' }, { key: 'status', label: 'Status' }] },
  opportunities: { title: 'Opportunities', endpoint: '/admin/opportunities', icon: BriefcaseBusiness, search: true, columns: [{ key: 'title', label: 'Opportunity' }, { key: 'organization.name', label: 'Organization' }, { key: 'category.name', label: 'Category' }, { key: 'slots_filled', label: 'Filled' }, { key: 'status', label: 'Status' }] },
  categories: { title: 'Categories', endpoint: '/admin/categories', icon: Tags, columns: [{ key: 'name', label: 'Category' }, { key: 'description', label: 'Description' }, { key: 'opportunities_count', label: 'Opportunities' }] },
  applications: { title: 'Applications', endpoint: '/admin/applications', icon: ClipboardList, search: true, columns: [{ key: 'user.name', label: 'Volunteer' }, { key: 'opportunity.title', label: 'Opportunity' }, { key: 'created_at', label: 'Applied' }, { key: 'status', label: 'Status' }] },
  activities: { title: 'Activities', endpoint: '/admin/activities', icon: Activity, columns: [{ key: 'title', label: 'Opportunity' }, { key: 'organization.name', label: 'Organization' }, { key: 'starts_at', label: 'Starts' }, { key: 'status', label: 'Status' }] },
  notifications: { title: 'Notifications', endpoint: '/admin/notifications', icon: Bell, columns: [{ key: 'title', label: 'Notification' }, { key: 'type', label: 'Type' }, { key: 'recipient_count', label: 'Recipients' }, { key: 'sent_at', label: 'Sent' }] },
};

function AdminSection({ admin, onAdminUpdate }: { admin: AdminUser; onAdminUpdate: (admin: AdminUser) => void }) {
  const { section = '' } = useParams();
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedVolunteerId, setSelectedVolunteerId] = useState<number | null>(null);
  const [recordDialog, setRecordDialog] = useState<{ mode: 'view' | 'edit' | 'create'; record?: Record<string, unknown> } | null>(null);
  const [opportunityCreateOpen, setOpportunityCreateOpen] = useState(false);
  const [opportunityEditRecord, setOpportunityEditRecord] = useState<Record<string, unknown> | null>(null);
  const config = sections[section];

  useEffect(() => {
    if (!config) return;
    setLoading(true);
    setError('');
    const params: Record<string, string> = {};
    if (search.trim()) params.search = search.trim();
    if (statusFilter) params.status = statusFilter;
    adminClient.get(config.endpoint, { params })
      .then(({ data }) => {
        let items: unknown = data.data;
        if (section === 'activities') {
          items = data.data?.upcoming ?? [];
        } else if (section === 'notifications') {
          items = data.notifications?.data ?? [];
        }
        setRows(Array.isArray(items) ? items as Array<Record<string, unknown>> : []);
      })
      .catch((requestError: unknown) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [config, reload, search, section, statusFilter]);

  if (section === 'reports') return <ReportsPage />;
  if (section === 'settings') return <SettingsPage admin={admin} onUpdated={onAdminUpdate} />;
  if (!config) return <Navigate to="/admin" replace />;
  const SectionIcon = config.icon;
  const createLabel: Record<string, string> = {
    organizations: 'Add organization',
    opportunities: 'Add opportunity',
    categories: 'Add category',
    notifications: 'Send notification',
  };

  const mutate = async (url: string, method: 'patch' | 'delete', payload?: Record<string, unknown>) => {
    setError('');
    try {
      if (method === 'patch') await adminClient.patch(url, payload);
      else await adminClient.delete(url);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  const create = async () => {
    if (section === 'opportunities') {
      setOpportunityCreateOpen(true);
      return;
    }
    if (section === 'organizations' || section === 'categories') {
      setRecordDialog({ mode: 'create' });
      return;
    }

    try {
      const result = await showCreateDialog(section);
      if (!result) return;
      await adminClient.post(config.endpoint, result);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  return (
    <section>
      <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="flex items-center gap-4">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-700 shadow-sm ring-1 ring-blue-100"><SectionIcon size={24} strokeWidth={1.8} /></div>
          <div><p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-600">Management workspace</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{config.title}</h1><p className="mt-1.5 text-sm text-slate-500">Review and manage your VolunteerHub {config.title.toLowerCase()}.</p></div>
        </div>
        {createLabel[section] && <button onClick={() => void create()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/15 transition hover:-translate-y-0.5 hover:bg-blue-700"><Plus size={17} />{createLabel[section]}</button>}
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.03]">
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-white p-4 sm:flex-row sm:items-center sm:px-5">
          {config.search && <label className="relative flex-1 sm:max-w-sm"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${config.title.toLowerCase()}…`} className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500" /></label>}
          {section === 'applications'
            ? <div className="flex flex-wrap items-center gap-2" aria-label="Filter applications by status">
                {[['', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['completed', 'Completed']].map(([value, label]) =>
                  <button
                    key={value}
                    type="button"
                    onClick={() => setStatusFilter(value)}
                    aria-pressed={statusFilter === value}
                    className={`min-h-10 rounded-xl px-3.5 text-xs font-semibold capitalize transition focus:outline-none focus:ring-4 focus:ring-blue-500/10 ${statusFilter === value ? 'bg-blue-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700'}`}
                  >{label}</button>
                )}
              </div>
            : ['volunteers', 'opportunities', 'organizations'].includes(section) && <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-500"><option value="">All statuses</option>{(section === 'opportunities' ? ['draft', 'published', 'closed', 'completed'] : ['active', 'suspended']).map((status) => <option key={status} value={status}>{status}</option>)}</select>}
          <span className="inline-flex items-center justify-center rounded-lg bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-500">{rows.length} {rows.length === 1 ? 'record' : 'records'}</span>
          <button onClick={() => setReload((value) => value + 1)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"><RefreshCw size={15} />Refresh</button>
        </div>
        {error && <div role="alert" className="m-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {loading ? <LoadingPanel /> : rows.length === 0 ? <EmptyPanel title={`No ${config.title.toLowerCase()} found`} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400"><tr>{config.columns.map((column) => <th className="px-5 py-4" key={column.key}>{column.label}</th>)}<th className="px-5 py-4 text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => <tr key={String(row.id)} className="group transition-colors hover:bg-blue-50/30">
                  {config.columns.map((column) => {
                    const value = getValue(row, column.key);
                    const displayValue = value === null || value === undefined || value === '' ? '—' : String(value);
                    const avatarUrl = typeof row.avatar_url === 'string' ? row.avatar_url : null;
                    return <td className={`max-w-64 px-5 py-4 ${column === config.columns[0] ? 'font-medium text-slate-800' : 'text-slate-600'}`} key={column.key}>
                      {section === 'volunteers' && column.key === 'name'
                        ? <div className="flex items-center gap-3">
                            {avatarUrl ? <img src={avatarUrl} alt="" className="h-10 w-10 rounded-xl object-cover ring-1 ring-slate-200" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 text-sm font-bold text-blue-700">{String(value ?? 'V').slice(0, 1).toUpperCase()}</span>}
                            <div><div className="font-semibold text-slate-800">{displayValue}</div><div className="mt-0.5 text-[11px] font-normal text-slate-400">Volunteer #{String(row.id)}</div></div>
                          </div>
                        : column.key === 'status'
                          ? section === 'applications'
                            ? <select
                                aria-label={`Change application status for row ${String(row.id)}`}
                                value={String(value ?? 'pending')}
                                onChange={(event) => void mutate(`/admin/applications/${String(row.id)}/status`, 'patch', { status: event.target.value })}
                                className="min-h-10 min-w-32 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold capitalize text-slate-700 outline-none transition hover:border-blue-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                              >
                                {['pending', 'approved', 'rejected', 'completed'].map((status) => <option key={status} value={status}>{status}</option>)}
                              </select>
                            : <StatusBadge status={String(value ?? 'unknown')} />
                          : column.key.endsWith('_at') && value
                            ? new Date(String(value)).toLocaleDateString()
                            : displayValue}
                    </td>;
                  })}
                  <td className="px-5 py-3 text-right"><RowActions
                    section={section}
                    row={row}
                    onView={section === 'volunteers' ? setSelectedVolunteerId : section === 'organizations' || section === 'categories' ? (id) => {
                      const record = rows.find((item) => Number(item.id) === id);
                      if (record) setRecordDialog({ mode: 'view', record });
                    } : undefined}
                    onEdit={section === 'organizations' || section === 'categories' ? (id) => {
                      const record = rows.find((item) => Number(item.id) === id);
                      if (record) setRecordDialog({ mode: 'edit', record });
                    } : section === 'opportunities' ? (id) => {
                      const record = rows.find((item) => Number(item.id) === id);
                      if (record) setOpportunityEditRecord(record);
                    } : undefined}
                    onAction={(action, method, value) => void mutate(action, method, value)}
                  /></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {section === 'volunteers' && selectedVolunteerId !== null && <VolunteerDetailsDialog volunteerId={selectedVolunteerId} onClose={() => setSelectedVolunteerId(null)} />}
      {section === 'opportunities' && opportunityCreateOpen && <OpportunityCreateDialog
        onClose={() => setOpportunityCreateOpen(false)}
        onSaved={() => {
          setOpportunityCreateOpen(false);
          setReload((value) => value + 1);
        }}
      />}
      {section === 'opportunities' && opportunityEditRecord && <OpportunityCreateDialog
        record={opportunityEditRecord}
        onClose={() => setOpportunityEditRecord(null)}
        onSaved={() => {
          setOpportunityEditRecord(null);
          setReload((value) => value + 1);
        }}
      />}
      {(section === 'organizations' || section === 'categories') && recordDialog && <OrganizationCategoryDialog
        section={section}
        mode={recordDialog.mode}
        record={recordDialog.record}
        onClose={() => setRecordDialog(null)}
        onSaved={() => {
          setRecordDialog(null);
          setReload((value) => value + 1);
        }}
      />}
    </section>
  );
}

function getValue(row: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => {
    if (typeof value !== 'object' || value === null) return undefined;
    return (value as Record<string, unknown>)[key];
  }, row);
}

function RowActions({ section, row, onAction, onView, onEdit }: { section: string; row: Record<string, unknown>; onAction: (action: string, method: 'patch' | 'delete', payload?: Record<string, unknown>) => void; onView?: (id: number) => void; onEdit?: (id: number) => void }) {
  const id = Number(row.id);
  if (section === 'volunteers') return <div className="inline-flex items-center gap-2">
    <button onClick={() => onView?.(id)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10">
      <Eye size={15} /> <span>View profile</span>
    </button>
    <button onClick={() => onAction(`/admin/volunteers/${id}/status`, 'patch', { status: row.status === 'active' ? 'suspended' : 'active' })} className={`inline-flex min-h-10 items-center justify-center rounded-xl px-3.5 text-xs font-semibold shadow-sm transition focus:outline-none focus:ring-4 ${row.status === 'active' ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 focus:ring-rose-500/10' : 'bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500/15'}`}>
      {row.status === 'active' ? 'Suspend' : 'Activate'}
    </button>
  </div>;
  if (section === 'organizations' || section === 'categories') return <div className="inline-flex items-center gap-1.5">
    <button onClick={() => onView?.(id)} aria-label={`View ${section === 'organizations' ? 'organization' : 'category'}`} title="View details" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10"><Eye size={16} /></button>
    <button onClick={() => onEdit?.(id)} aria-label={`Edit ${section === 'organizations' ? 'organization' : 'category'}`} title="Edit" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 focus:outline-none focus:ring-4 focus:ring-amber-500/10"><Pencil size={16} /></button>
    <button onClick={() => window.confirm(`Permanently delete this ${section === 'organizations' ? 'organization' : 'category'}? This cannot be undone and seeders will not recreate it.`) && onAction(`/admin/${section}/${id}`, 'delete')} aria-label={`Permanently delete ${section === 'organizations' ? 'organization' : 'category'}`} title="Permanently delete" className="grid h-10 w-10 place-items-center rounded-xl border border-rose-100 bg-rose-50 text-rose-600 transition hover:border-rose-200 hover:bg-rose-100 focus:outline-none focus:ring-4 focus:ring-rose-500/10"><Trash2 size={16} /></button>
  </div>;
  if (section === 'opportunities') return <div className="inline-flex items-center gap-1.5">
    <button onClick={() => onEdit?.(id)} aria-label="Edit opportunity" title="Edit opportunity" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 focus:outline-none focus:ring-4 focus:ring-amber-500/10"><Pencil size={16} /></button>
    <button onClick={() => onAction(`/admin/opportunities/${id}/publish`, 'patch')} aria-label={row.status === 'published' ? 'Unpublish opportunity' : 'Publish opportunity'} title={row.status === 'published' ? 'Unpublish' : 'Publish'} className="grid h-10 w-10 place-items-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 transition hover:bg-blue-100 focus:outline-none focus:ring-4 focus:ring-blue-500/10">{row.status === 'published' ? <Eye size={16} /> : <RefreshCw size={16} />}</button>
    <button onClick={() => window.confirm('Permanently delete this opportunity? This cannot be undone and seeders will not recreate it.') && onAction(`/admin/opportunities/${id}`, 'delete')} aria-label="Permanently delete opportunity" title="Permanently delete opportunity" className="grid h-10 w-10 place-items-center rounded-xl border border-rose-100 bg-rose-50 text-rose-600 transition hover:border-rose-200 hover:bg-rose-100 focus:outline-none focus:ring-4 focus:ring-rose-500/10"><Trash2 size={16} /></button>
  </div>;
  if (section === 'applications') return <div className="inline-flex gap-2">
    <button
      type="button"
      disabled={row.status === 'approved'}
      onClick={() => onAction(`/admin/applications/${id}/status`, 'patch', { status: 'approved' })}
      className="inline-flex min-h-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-100 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-50"
    >Approve</button>
    <button
      type="button"
      disabled={row.status === 'rejected'}
      onClick={() => onAction(`/admin/applications/${id}/status`, 'patch', { status: 'rejected' })}
      className="inline-flex min-h-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-semibold text-rose-700 shadow-sm transition hover:bg-rose-100 focus:outline-none focus:ring-4 focus:ring-rose-500/10 disabled:cursor-not-allowed disabled:opacity-50"
    >Reject</button>
  </div>;
  return null;
}

type VolunteerDetails = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  avatar_url: string | null;
  created_at: string | null;
  last_login_at: string | null;
  profile: {
    bio?: string | null;
    city?: string | null;
    country?: string | null;
    availability?: string | null;
    total_hours?: number | string | null;
  } | null;
  skills: Array<{ id: number; name: string }>;
  applications: Array<{ id: number; status: string; created_at: string; opportunity?: { title: string; organization?: { name: string } } }>;
  participations: Array<{ id: number; activity_date: string; attendance_status: string; hours_recorded: number | string; opportunity?: { title: string; location?: string } }>;
  volunteer_hours: Array<{ id: number; logged_date: string; hours: number | string; status: string; opportunity?: { title: string } }>;
};

function VolunteerDetailsDialog({ volunteerId, onClose }: { volunteerId: number; onClose: () => void }) {
  const [volunteer, setVolunteer] = useState<VolunteerDetails | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  useEffect(() => {
    setVolunteer(null);
    setError('');
    adminClient.get<{ data: VolunteerDetails }>(`/admin/volunteers/${volunteerId}`)
      .then(({ data }) => setVolunteer(data.data))
      .catch((requestError: unknown) => setError(getErrorMessage(requestError)));
  }, [volunteerId]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="volunteer-details-title" className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between border-b border-slate-100 bg-gradient-to-r from-blue-50/80 to-white px-5 py-5 sm:px-7">
          <div className="flex items-center gap-3">
            {volunteer?.avatar_url
              ? <img src={volunteer.avatar_url} alt="" className="h-12 w-12 rounded-2xl object-cover ring-2 ring-white shadow-sm" />
              : <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-100 text-lg font-bold text-blue-700">{volunteer?.name.slice(0, 1).toUpperCase() ?? <Users size={20} />}</span>}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-600">Volunteer record</p>
              <h2 id="volunteer-details-title" className="mt-1 text-lg font-semibold text-slate-900">{volunteer?.name ?? 'Volunteer details'}</h2>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close volunteer details" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"><X size={18} /></button>
        </div>
        <div className="max-h-[calc(92vh-82px)] overflow-y-auto p-5 sm:p-7">
          {error ? <ErrorPanel message={error} /> : !volunteer ? <LoadingPanel /> : (
            <div className="space-y-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <DetailTile icon={<Mail size={16} />} label="Email" value={volunteer.email} />
                <DetailTile icon={<Phone size={16} />} label="Phone" value={volunteer.phone} />
                <DetailTile icon={<MapPin size={16} />} label="Location" value={[volunteer.profile?.city, volunteer.profile?.country].filter(Boolean).join(', ')} />
                <DetailTile icon={<CalendarDays size={16} />} label="Joined" value={volunteer.created_at ? new Date(volunteer.created_at).toLocaleDateString() : null} />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4"><div className="text-2xl font-semibold text-blue-900">{volunteer.applications.length}</div><div className="mt-1 text-xs font-medium text-blue-700">Applications</div></div>
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4"><div className="text-2xl font-semibold text-emerald-900">{volunteer.participations.length}</div><div className="mt-1 text-xs font-medium text-emerald-700">Activities</div></div>
                <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-4"><div className="flex items-center gap-2"><Clock3 size={17} className="text-violet-600" /><span className="text-2xl font-semibold text-violet-900">{Number(volunteer.profile?.total_hours ?? 0).toLocaleString()}</span></div><div className="mt-1 text-xs font-medium text-violet-700">Volunteer hours</div></div>
              </div>
              {volunteer.profile?.bio && <section><h3 className="mb-2 text-sm font-semibold text-slate-800">About</h3><p className="rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">{volunteer.profile.bio}</p></section>}
              <section>
                <h3 className="mb-3 text-sm font-semibold text-slate-800">Skills</h3>
                {volunteer.skills.length ? <div className="flex flex-wrap gap-2">{volunteer.skills.map((skill) => <span key={skill.id} className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">{skill.name}</span>)}</div> : <p className="text-sm text-slate-400">No skills added.</p>}
              </section>
              <section>
                <div className="mb-3 flex items-center gap-2"><FileText size={16} className="text-slate-400" /><h3 className="text-sm font-semibold text-slate-800">Application history</h3></div>
                {volunteer.applications.length ? <div className="space-y-2">{volunteer.applications.slice(0, 5).map((application) => <div key={application.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-4 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-700">{application.opportunity?.title ?? 'Opportunity'}</p><p className="mt-1 truncate text-xs text-slate-400">{application.opportunity?.organization?.name ?? 'Organization'} · {new Date(application.created_at).toLocaleDateString()}</p></div><StatusBadge status={application.status} /></div>)}</div> : <p className="text-sm text-slate-400">No applications yet.</p>}
              </section>
              {volunteer.participations.length > 0 && <section>
                <h3 className="mb-3 text-sm font-semibold text-slate-800">Recent activities</h3>
                <div className="space-y-2">{volunteer.participations.slice(0, 5).map((activity) => <div key={activity.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-4 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-700">{activity.opportunity?.title ?? 'Volunteer activity'}</p><p className="mt-1 text-xs text-slate-400">{new Date(activity.activity_date).toLocaleDateString()} · {Number(activity.hours_recorded).toLocaleString()} hours</p></div><StatusBadge status={activity.attendance_status} /></div>)}</div>
              </section>}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function DetailTile({ icon, label, value }: { icon: ReactNode; label: string; value: string | null | undefined }) {
  return <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3.5">
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-50 text-slate-500">{icon}</span>
    <div className="min-w-0"><div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</div><div className="mt-1 truncate text-sm font-medium text-slate-700">{value || 'Not provided'}</div></div>
  </div>;
}

type OrganizationCategoryForm = {
  name: string;
  description: string;
  website: string;
  contact_email: string;
  phone: string;
  city: string;
  country: string;
  status: string;
  is_verified: boolean;
  icon: string;
};

function OrganizationCategoryDialog({
  section,
  mode,
  record,
  onClose,
  onSaved,
}: {
  section: 'organizations' | 'categories';
  mode: 'view' | 'edit' | 'create';
  record?: Record<string, unknown>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<OrganizationCategoryForm>(() => ({
    name: String(record?.name ?? ''),
    description: String(record?.description ?? ''),
    website: String(record?.website ?? ''),
    contact_email: String(record?.contact_email ?? ''),
    phone: String(record?.phone ?? ''),
    city: String(record?.city ?? ''),
    country: String(record?.country ?? ''),
    status: String(record?.status ?? 'active'),
    is_verified: Boolean(record?.is_verified ?? false),
    icon: String(record?.icon ?? ''),
  }));
  const [details, setDetails] = useState<Record<string, unknown> | undefined>(record);
  const [loadingDetails, setLoadingDetails] = useState(mode === 'view' && section === 'organizations');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const title = section === 'organizations' ? 'Organization' : 'Category';

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  useEffect(() => {
    if (mode !== 'view' || section !== 'organizations' || !record?.id) return;
    adminClient.get<{ data: Record<string, unknown> }>(`/admin/organizations/${record.id}`)
      .then(({ data }) => setDetails(data.data))
      .catch((requestError: unknown) => setError(getErrorMessage(requestError)))
      .finally(() => setLoadingDetails(false));
  }, [mode, record?.id, section]);

  const updateForm = (key: keyof OrganizationCategoryForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = section === 'organizations'
      ? {
          name: form.name.trim(),
          description: form.description.trim() || null,
          website: form.website.trim() || null,
          contact_email: form.contact_email.trim() || null,
          phone: form.phone.trim() || null,
          city: form.city.trim() || null,
          country: form.country.trim() || null,
          status: form.status,
          is_verified: form.is_verified,
        }
      : {
          name: form.name.trim(),
          description: form.description.trim() || null,
          icon: form.icon.trim() || null,
        };
    try {
      if (mode === 'edit' && record?.id) {
        await adminClient.put(`/admin/${section}/${record.id}`, payload);
      } else {
        await adminClient.post(`/admin/${section}`, payload);
      }
      onSaved();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const opportunities = Array.isArray(details?.opportunities)
    ? details.opportunities as Array<Record<string, unknown>>
    : [];
  const modeTitle = mode === 'view' ? `${title} details` : mode === 'edit' ? `Edit ${title.toLowerCase()}` : `Add ${title.toLowerCase()}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="organization-category-title" className="max-h-[92vh] w-full max-w-2xl overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between border-b border-slate-100 bg-gradient-to-r from-blue-50/80 to-white px-5 py-5 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-100 text-blue-700">{section === 'organizations' ? <Building2 size={20} /> : <Tags size={20} />}</span>
            <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-600">Management</p><h2 id="organization-category-title" className="mt-1 text-lg font-semibold text-slate-900">{modeTitle}</h2></div>
          </div>
          <button onClick={onClose} aria-label="Close dialog" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"><X size={18} /></button>
        </div>

        {mode === 'view' ? (
          <div className="max-h-[calc(92vh-82px)] space-y-5 overflow-y-auto p-5 sm:p-7">
            {error ? <ErrorPanel message={error} /> : loadingDetails ? <LoadingPanel /> : <>
              <div>
                <h3 className="text-xl font-semibold text-slate-900">{String(details?.name ?? '—')}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{String(details?.description || 'No description provided.')}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {section === 'organizations' && <>
                  <DetailTile icon={<Mail size={16} />} label="Contact email" value={typeof details?.contact_email === 'string' ? details.contact_email : null} />
                  <DetailTile icon={<Phone size={16} />} label="Phone" value={typeof details?.phone === 'string' ? details.phone : null} />
                  <DetailTile icon={<MapPin size={16} />} label="Location" value={[details?.city, details?.country].filter((value): value is string => typeof value === 'string' && value.length > 0).join(', ')} />
                  <DetailTile icon={<Eye size={16} />} label="Website" value={typeof details?.website === 'string' ? details.website : null} />
                </>}
                <DetailTile icon={section === 'organizations' ? <Building2 size={16} /> : <Tags size={16} />} label="Status" value={String(details?.status ?? 'Active')} />
              </div>
              <section>
                <h3 className="mb-3 text-sm font-semibold text-slate-800">Opportunities ({opportunities.length})</h3>
                {opportunities.length ? <div className="space-y-2">{opportunities.slice(0, 8).map((opportunity) => <div key={String(opportunity.id)} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-4 py-3"><span className="truncate text-sm font-medium text-slate-700">{String(opportunity.title ?? 'Opportunity')}</span><StatusBadge status={String(opportunity.status ?? 'unknown')} /></div>)}</div> : <p className="text-sm text-slate-400">No opportunities linked yet.</p>}
              </section>
              <div className="flex justify-end"><button onClick={onClose} className="min-h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">Close</button></div>
            </>}
          </div>
        ) : (
          <form onSubmit={submit} className="max-h-[calc(92vh-82px)] overflow-y-auto p-5 sm:p-7">
            {error && <div role="alert" className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Name <span className="text-rose-500">*</span>
                <input required autoFocus value={form.name} onChange={(event) => updateForm('name', event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
              </label>
              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Description
                <textarea rows={3} value={form.description} onChange={(event) => updateForm('description', event.target.value)} className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
              </label>
              {section === 'organizations' ? <>
                <label className="block text-sm font-medium text-slate-700">Contact email
                  <input type="email" value={form.contact_email} onChange={(event) => updateForm('contact_email', event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                </label>
                <label className="block text-sm font-medium text-slate-700">Phone
                  <input value={form.phone} onChange={(event) => updateForm('phone', event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                </label>
                <label className="block text-sm font-medium text-slate-700">Website
                  <input type="url" value={form.website} onChange={(event) => updateForm('website', event.target.value)} placeholder="https://" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                </label>
                <label className="block text-sm font-medium text-slate-700">City
                  <input value={form.city} onChange={(event) => updateForm('city', event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                </label>
                <label className="block text-sm font-medium text-slate-700">Country
                  <input value={form.country} onChange={(event) => updateForm('country', event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                </label>
                <label className="block text-sm font-medium text-slate-700">Status
                  <select value={form.status} onChange={(event) => updateForm('status', event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"><option value="active">Active</option><option value="pending">Pending</option><option value="suspended">Suspended</option></select>
                </label>
                <label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 sm:col-span-2">
                  <input type="checkbox" checked={form.is_verified} onChange={(event) => updateForm('is_verified', event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  Mark organization as verified
                </label>
              </> : <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Icon name
                <input value={form.icon} onChange={(event) => updateForm('icon', event.target.value)} placeholder="e.g. leaf, book, heart" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
              </label>}
            </div>
            <div className="mt-7 flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-5 sm:flex-row">
              <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">
                <Plus size={16} />{saving ? 'Saving…' : mode === 'edit' ? 'Save changes' : `Create ${title.toLowerCase()}`}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

async function showCreateDialog(section: string): Promise<Record<string, unknown> | null> {
  if (section === 'organizations') {
    const name = window.prompt('Organization name');
    if (!name?.trim()) return null;
    return { name: name.trim(), status: 'active', is_verified: true };
  }
  if (section === 'categories') {
    const name = window.prompt('Category name');
    if (!name?.trim()) return null;
    return { name: name.trim() };
  }
  if (section === 'notifications') {
    const title = window.prompt('Notification title');
    if (!title?.trim()) return null;
    const message = window.prompt('Notification message');
    if (!message?.trim()) return null;
    return { title: title.trim(), message: message.trim(), type: 'announcement', target_scope: 'all_volunteers' };
  }
  const orgResult = await adminClient.get('/admin/organizations', { params: { per_page: 100 } });
  const orgs = Array.isArray(orgResult.data.data) ? orgResult.data.data as Array<{ id: number; name: string }> : [];
  if (orgs.length === 0) {
    window.alert('Create an organization before adding an opportunity.');
    return null;
  }
  const title = window.prompt('Opportunity title');
  if (!title?.trim()) return null;
  const summary = window.prompt('Short summary');
  if (!summary?.trim()) return null;
  const description = window.prompt('Opportunity description');
  if (!description?.trim()) return null;
  const slots = Number(window.prompt('Volunteer capacity', '10') ?? 0);
  if (!Number.isInteger(slots) || slots < 1) return null;
  return { organization_id: orgs[0].id, title: title.trim(), summary: summary.trim(), description: description.trim(), slots_total: slots, status: 'draft' };
}

function OpportunityCreateDialog({ record, onClose, onSaved }: { record?: Record<string, unknown>; onClose: () => void; onSaved: () => void }) {
  const [organizations, setOrganizations] = useState<Array<{ id: number; name: string }>>([]);
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [organizationId, setOrganizationId] = useState(record?.organization_id ? String(record.organization_id) : '');
  const [categoryId, setCategoryId] = useState(record?.category_id ? String(record.category_id) : '');
  const [title, setTitle] = useState(typeof record?.title === 'string' ? record.title : '');
  const [summary, setSummary] = useState(typeof record?.summary === 'string' ? record.summary : '');
  const [description, setDescription] = useState(typeof record?.description === 'string' ? record.description : '');
  const [location, setLocation] = useState(typeof record?.location === 'string' ? record.location : '');
  const [startsAt, setStartsAt] = useState(typeof record?.starts_at === 'string' ? record.starts_at.slice(0, 16) : '');
  const [endsAt, setEndsAt] = useState(typeof record?.ends_at === 'string' ? record.ends_at.slice(0, 16) : '');
  const [deadline, setDeadline] = useState(typeof record?.application_deadline === 'string' ? record.application_deadline.slice(0, 16) : '');
  const [slots, setSlots] = useState(record?.slots_total ? String(record.slots_total) : '10');
  const [status, setStatus] = useState(typeof record?.status === 'string' ? record.status : 'published');
  const [images, setImages] = useState<Array<{ file: File; preview: string }>>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      adminClient.get('/admin/organizations', { params: { per_page: 100 } }),
      adminClient.get('/admin/categories', { params: { per_page: 100 } }),
    ]).then(([orgResult, categoryResult]) => {
      setOrganizations(Array.isArray(orgResult.data.data) ? orgResult.data.data : []);
      setCategories(Array.isArray(categoryResult.data.data) ? categoryResult.data.data : []);
    }).catch((requestError: unknown) => setError(getErrorMessage(requestError)));
  }, []);

  const chooseImages = (files: FileList | null) => {
    if (!files) return;
    const additions = Array.from(files).slice(0, 4 - images.length).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((current) => [...current, ...additions].slice(0, 4));
  };

  const removeImage = (index: number) => {
    setImages((current) => {
      const removed = current[index];
      if (removed) URL.revokeObjectURL(removed.preview);
      return current.filter((_, imageIndex) => imageIndex !== index);
    });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!record && (images.length < 1 || images.length > 4)) {
      setError('Please select 1 to 4 opportunity images.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (record) {
        const fields = {
          organization_id: Number(organizationId),
          ...(categoryId ? { category_id: Number(categoryId) } : {}),
          title,
          summary,
          description,
          ...(location ? { location } : {}),
          ...(startsAt ? { starts_at: startsAt } : {}),
          ...(endsAt ? { ends_at: endsAt } : {}),
          ...(deadline ? { application_deadline: deadline } : {}),
          slots_total: Number(slots),
          status,
        };
        if (images.length === 0) {
          await adminClient.put(`/admin/opportunities/${record.id}`, fields);
        } else {
          const payload = new FormData();
          Object.entries(fields).forEach(([key, value]) => payload.append(key, String(value)));
          payload.append('_method', 'PUT');
          images.forEach(({ file }) => payload.append('images[]', file));
          await adminClient.post(`/admin/opportunities/${record.id}`, payload);
        }
      } else {
        const payload = new FormData();
        payload.append('organization_id', organizationId);
        if (categoryId) payload.append('category_id', categoryId);
        payload.append('title', title);
        payload.append('summary', summary);
        payload.append('description', description);
        if (location) payload.append('location', location);
        if (startsAt) payload.append('starts_at', startsAt);
        if (endsAt) payload.append('ends_at', endsAt);
        if (deadline) payload.append('application_deadline', deadline);
        payload.append('slots_total', slots);
        payload.append('status', status);
        images.forEach(({ file }) => payload.append('images[]', file));
        await adminClient.post('/admin/opportunities', payload);
      }
      onSaved();
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="create-opportunity-title" className="max-h-[96vh] w-full max-w-5xl overflow-hidden rounded-t-3xl bg-slate-50 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-7">
          <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Opportunity</p><h2 id="create-opportunity-title" className="mt-1 text-xl font-semibold text-slate-900">Create a new opportunity</h2></div>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-slate-100" aria-label="Close"><X size={20} /></button>
        </div>
        <form onSubmit={submit} className="max-h-[calc(96vh-73px)] overflow-y-auto">
          <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1.05fr)_minmax(280px,.95fr)] sm:p-7">
            <div>
              <div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-700">Opportunity images</span><span className="text-xs text-slate-400">{images.length}/4 selected · 1 required</span></div>
              {images.length > 0 && <div className="mt-2 grid grid-cols-2 gap-2">
                {images.map((image, index) => <div key={image.preview} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <img src={image.preview} alt={`Opportunity image ${index + 1}`} className="h-28 w-full object-cover" />
                  <button type="button" onClick={() => removeImage(index)} className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-slate-950/70 text-white sm:opacity-0 sm:group-hover:opacity-100" aria-label={`Remove image ${index + 1}`}><X size={14} /></button>
                  {index === 0 && <span className="absolute bottom-2 left-2 rounded-md bg-blue-600 px-2 py-1 text-[10px] font-semibold text-white">Cover</span>}
                </div>)}
              </div>}
              {images.length < 4 && <label className="mt-2 flex h-28 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-100 text-center text-slate-500 hover:border-blue-400 hover:bg-blue-50/40">
                <ImagePlus size={26} className="mb-2 text-blue-500" />
                <span className="text-sm font-semibold">Add 1–4 images</span>
                <span className="mt-1 text-[11px]">JPG, PNG or WebP · up to 5 MB each</span>
                <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => chooseImages(event.target.files)} />
              </label>}
            </div>
            <div className="space-y-5">
              <label className="block text-sm font-semibold text-slate-700">Organization<select required value={organizationId} onChange={(event) => setOrganizationId(event.target.value)} className={inputClass}><option value="">Select organization</option>{organizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}</select></label>
              <label className="block text-sm font-semibold text-slate-700">Category<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className={inputClass}><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
              <label className="block text-sm font-semibold text-slate-700">Title<input required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Community beach cleanup" className={inputClass} /></label>
              <label className="block text-sm font-semibold text-slate-700">Short summary<textarea required maxLength={320} rows={3} value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="A short overview shown in opportunity cards" className={inputClass + ' resize-none'} /></label>
            </div>
          </div>
          <div className="border-t border-slate-200 bg-white p-5 sm:p-7">
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700 md:col-span-2">Description<textarea required rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe responsibilities, impact, schedule and what volunteers should expect…" className={inputClass + ' resize-y'} /></label>
              <label className="block text-sm font-semibold text-slate-700">Location<input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="City or meeting point" className={inputClass} /></label>
              <label className="block text-sm font-semibold text-slate-700">Volunteer capacity<input required type="number" min={1} max={5000} value={slots} onChange={(event) => setSlots(event.target.value)} className={inputClass} /></label>
              <label className="block text-sm font-semibold text-slate-700">Starts at<input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className={inputClass} /></label>
              <label className="block text-sm font-semibold text-slate-700">Ends at<input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className={inputClass} /></label>
              <label className="block text-sm font-semibold text-slate-700">Application deadline<input type="datetime-local" value={deadline} onChange={(event) => setDeadline(event.target.value)} className={inputClass} /></label>
              <label className="block text-sm font-semibold text-slate-700">Status<select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass}><option value="published">Published</option><option value="draft">Draft</option><option value="closed">Closed</option></select></label>
            </div>
            {error && <div role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
              <button disabled={saving || !organizationId || (!record && images.length < 1)} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60">{saving ? (record ? 'Saving…' : 'Creating…') : (record ? 'Save changes' : 'Create opportunity')}</button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const tone = ['active', 'approved', 'published', 'attended', 'completed'].includes(status) ? 'bg-green-50 text-green-700'
    : ['pending', 'draft', 'registered'].includes(status) ? 'bg-amber-50 text-amber-700'
      : ['rejected', 'suspended', 'cancelled', 'absent'].includes(status) ? 'bg-red-50 text-red-700'
        : 'bg-slate-100 text-slate-600';
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${tone}`}>{status.replaceAll('_', ' ')}</span>;
}

function ReportsPage() {
  const [report, setReport] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const load = () => {
    setError('');
    adminClient.get<{ data: Record<string, unknown> }>('/admin/reports', { params: { from: from || undefined, to: to || undefined } })
      .then(({ data }) => setReport(data.data))
      .catch((requestError: unknown) => setError(getErrorMessage(requestError)));
  };
  useEffect(load, []);
  const summary = report?.summary as Record<string, number> | undefined;
  return <section>
    <div className="mb-6"><p className="text-sm font-medium text-blue-600">Insights</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">Reports & Analytics</h1><p className="mt-2 text-sm text-slate-500">Explore volunteer and program outcomes for a selected period.</p></div>
    <div className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
      <label className="text-xs font-medium text-slate-500">From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700" /></label>
      <label className="text-xs font-medium text-slate-500">To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700" /></label>
      <button onClick={load} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Apply filters</button>
      <button onClick={() => void exportReport(from, to).catch((requestError: unknown) => setError(getErrorMessage(requestError)))} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Export volunteers CSV</button>
    </div>
    {error ? <ErrorPanel message={error} /> : !summary ? <LoadingPanel /> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Object.entries(summary).map(([key, value]) => <div key={key} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="text-2xl font-semibold text-slate-900">{Number(value).toLocaleString()}</div><div className="mt-1 text-sm capitalize text-slate-500">{key.replaceAll('_', ' ')}</div></div>)}
    </div>}
  </section>;
}

function SettingsPage({ admin, onUpdated }: { admin: AdminUser; onUpdated: (admin: AdminUser) => void }) {
  const [name, setName] = useState(admin.name);
  const [email, setEmail] = useState(admin.email);
  const [theme, setTheme] = useState(admin.preferences?.theme ?? 'light');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const { data } = await adminClient.put<{ data: AdminUser }>('/admin/profile', { name, email, preferences: { theme } });
      onUpdated(data.data);
      setMessage('Your administrator profile has been updated.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  return <section>
    <div className="mb-6"><p className="text-sm font-medium text-blue-600">Workspace</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">Settings</h1><p className="mt-2 text-sm text-slate-500">Manage your Admin Manager account and preferences.</p></div>
    <form onSubmit={submit} className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="font-semibold text-slate-900">Admin Manager profile</h2><p className="mt-1 text-sm text-slate-500">Your account is the only administrator role in this system.</p>
      {message && <div role="status" className="mt-5 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{message}</div>}
      {error && <div role="alert" className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      <label className="mt-6 block text-sm font-medium text-slate-700">Full name<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label>
      <label className="mt-4 block text-sm font-medium text-slate-700">Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label>
      <label className="mt-4 block text-sm font-medium text-slate-700">Appearance<select value={theme} onChange={(event) => setTheme(event.target.value as 'light' | 'dark')} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3"><option value="light">Light mode</option><option value="dark">Dark mode preference</option></select></label>
      <button disabled={saving} className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? 'Saving…' : 'Save settings'}</button>
    </form>
  </section>;
}

function LoadingPanel() {
  return <div className="grid min-h-48 place-items-center text-sm text-slate-400">Loading live data…</div>;
}

function EmptyPanel({ title }: { title: string }) {
  return <div className="grid min-h-48 place-items-center text-sm text-slate-400">{title}</div>;
}

function ErrorPanel({ message }: { message: string }) {
  return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{message}</div>;
}

export default AdminPortal;
