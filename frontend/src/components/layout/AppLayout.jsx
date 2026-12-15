import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  ChevronDown,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  Target,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import useNotifications from '../../hooks/useNotifications';
import { Avatar, Badge } from '../common/ui';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/leads', label: 'Leads', icon: Target },
  { to: '/campaigns', label: 'Campaigns', icon: Megaphone },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/users', label: 'User Management', icon: Settings, roles: ['admin'] },
  { to: '/profile', label: 'Profile', icon: UserRound },
];

const roleLabels = {
  admin: 'Administrator',
  sales_manager: 'Sales Manager',
  sales_rep: 'Sales Representative',
  marketing_manager: 'Marketing Manager',
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { unread, refresh, setUnread } = useNotifications();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    refresh();
  }, [location.pathname, refresh]);

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const items = NAV.filter((item) => !item.roles || item.roles.includes(user?.role));

  const onSearch = (e) => {
    e.preventDefault();
    if (!search.trim()) return;
    navigate(`/companies?search=${encodeURIComponent(search.trim())}`);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className={`flex items-center gap-2.5 px-4 py-5 ${collapsed ? 'lg:justify-center lg:px-2' : ''}`}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 shadow-lg shadow-brand-900/30">
          <Sparkles className="h-4.5 w-4.5 text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-white">MarketPulse</p>
            <p className="truncate text-[10px] font-medium uppercase tracking-widest text-slate-400">Sales Intelligence</p>
          </div>
        )}
        <button className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu">
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''} ${collapsed ? 'lg:justify-center lg:px-2' : ''}`}
            title={collapsed ? label : undefined}
          >
            <Icon className="h-4.5 w-4.5 shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
            {!collapsed && label === 'Notifications' && unread > 0 && (
              <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{unread}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-2">
        {!collapsed && (
          <div className="mb-2 rounded-xl bg-white/5 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Try the demo site</p>
            <a href="/demo" target="_blank" rel="noreferrer" className="mt-1 block text-xs font-medium text-brand-200 hover:text-white">
              Open jewellery ERP website →
            </a>
          </div>
        )}
        <NavLink to="/profile" className={`nav-link ${collapsed ? 'lg:justify-center lg:px-2' : ''}`}>
          <Avatar first={user?.firstName} last={user?.lastName} color={user?.avatarColor} size="sm" />
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold text-white">{user?.firstName} {user?.lastName}</span>
              <span className="block truncate text-[10px] text-slate-400">{roleLabels[user?.role]}</span>
            </span>
          )}
        </NavLink>
        <button
          onClick={logout}
          className={`mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-rose-500/20 hover:text-white ${collapsed ? 'lg:justify-center lg:px-2' : ''}`}
        >
          <LogOut className="h-4.5 w-4.5" />
          {!collapsed && 'Logout'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden bg-navy-950 lg:flex lg:flex-col ${collapsed ? 'lg:w-[76px]' : 'lg:w-64'} transition-all duration-200`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-navy-950 shadow-pop">{SidebarContent}</aside>
        </div>
      )}

      <div className={`transition-all duration-200 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <button
              className="hidden rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:block"
              onClick={() => setCollapsed((v) => !v)}
              aria-label="Toggle sidebar"
            >
              {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
            </button>

            <form onSubmit={onSearch} className="relative hidden max-w-md flex-1 sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search companies, accounts..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-50"
              />
            </form>

            <div className="ml-auto flex items-center gap-1.5">
              <a
                href="/demo"
                target="_blank"
                rel="noreferrer"
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-brand-300 hover:text-brand-700 md:flex"
              >
                Demo site
              </a>
              <button
                className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                onClick={() => {
                  navigate('/notifications');
                  setUnread(0);
                }}
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unread > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </button>

              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setProfileOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-slate-100"
                >
                  <Avatar first={user?.firstName} last={user?.lastName} color={user?.avatarColor} />
                  <span className="hidden text-left sm:block">
                    <span className="block text-xs font-semibold text-slate-800">{user?.firstName} {user?.lastName}</span>
                    <span className="block text-[10px] text-slate-500">{roleLabels[user?.role]}</span>
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-60 animate-fade-in overflow-hidden rounded-xl border border-slate-200 bg-white shadow-pop">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <p className="text-sm font-semibold text-navy-900">{user?.firstName} {user?.lastName}</p>
                      <p className="truncate text-xs text-slate-500">{user?.email}</p>
                      <Badge tone="brand" className="mt-2">{roleLabels[user?.role]}</Badge>
                    </div>
                    <button onClick={() => navigate('/profile')} className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
                      <UserRound className="h-4 w-4" /> My profile
                    </button>
                    <button onClick={logout} className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50">
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
