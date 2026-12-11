import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bot,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileSearch,
  FolderLock,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Route as RouteIcon,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { tr } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { to: '/dashboard', key: 'navDashboard', icon: LayoutDashboard },
      { to: '/schemes', key: 'navSchemes', icon: Search },
      { to: '/eligibility', key: 'navEligibility', icon: ClipboardCheck },
    ],
  },
  {
    title: 'Intelligence & Simulation',
    items: [
      { to: '/doctor', key: 'navDoctor', icon: FileSearch },
      { to: '/simulator', key: 'navSimulator', icon: Activity },
      { to: '/journey', key: 'navJourney', icon: RouteIcon },
    ],
  },
  {
    title: 'Assistants & Capture',
    items: [
      { to: '/assistant', key: 'navAssistant', icon: Bot },
      { to: '/camera', key: 'navCamera', icon: Camera },
      { to: '/voice', key: 'navVoice', icon: Mic },
    ],
  },
  {
    title: 'Citizen Records',
    items: [
      { to: '/tracker', key: 'navTracker', icon: CheckCircle2 },
      { to: '/vault', key: 'navVault', icon: FolderLock },
      { to: '/memory', key: 'navMemory', icon: Database },
      { to: '/settings', key: 'navSettings', icon: Settings },
    ],
  },
];

export function AppLayout() {
  const { user, lang, setLang, enterDemo, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200/80">
      <div>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <NavLink to="/" onClick={() => setMobileOpen(false)}>
            <BrandLogo size="sm" />
          </NavLink>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="px-3 py-4 space-y-5 overflow-y-auto max-h-[calc(100vh-145px)]">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all ${
                          isActive
                            ? 'bg-[#2563EB]/10 text-[#2563EB] font-semibold'
                            : 'text-[#475569] hover:bg-slate-100/80 hover:text-[#142D50]'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{tr(item.key, lang)}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="p-3 border-t border-slate-100 bg-slate-50/70">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#142D50] text-xs font-bold text-white">
            {user?.full_name?.charAt(0).toUpperCase() || 'C'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#142D50]">{user?.full_name}</p>
            <p className="truncate text-[11px] text-[#64748B]">
              {user?.is_demo ? `Demo (${user.demo_persona})` : user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title={tr('logout', lang)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#142D50]/40 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
          <div className="flex items-center justify-between px-4 sm:px-6 py-3 gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-xl border border-slate-200 p-2 text-[#142D50] hover:bg-slate-50"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="hidden sm:flex items-center gap-2 text-xs text-[#64748B]">
                <span className="inline-flex h-2 w-2 rounded-full bg-[#16A34A]" />
                <span>CIVIXA Intelligence Ready</span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Demo Persona Quick Switcher */}
              {user?.is_demo && (
                <div className="hidden md:flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs">
                  <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span className="font-semibold text-amber-900">Demo Persona:</span>
                  {(['student', 'farmer', 'professional'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => void enterDemo(p)}
                      className={`rounded-lg px-2 py-0.5 capitalize font-medium transition-colors ${
                        user.demo_persona === p
                          ? 'bg-[#142D50] text-white'
                          : 'text-amber-900 hover:bg-amber-100'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}

              {/* Language Switcher */}
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                <Globe className="ml-2 mr-1 h-3.5 w-3.5 text-[#64748B]" />
                <button
                  type="button"
                  onClick={() => void setLang('en')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    lang === 'en' ? 'bg-white text-[#142D50] shadow-xs' : 'text-[#64748B]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => void setLang('hi')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    lang === 'hi' ? 'bg-white text-[#142D50] shadow-xs' : 'text-[#64748B]'
                  }`}
                >
                  हिंदी
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate('/assistant')}
                className="btn-primary !py-1.5 !px-3 !text-xs"
              >
                <Bot className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ask CIVI</span>
              </button>
            </div>
          </div>

          {user?.is_demo && (
            <div className="bg-amber-50/90 border-t border-amber-200/70 px-4 sm:px-6 py-1.5 text-[11px] font-medium text-amber-900 flex flex-wrap items-center justify-between gap-2">
              <span>{tr('demoBanner', lang)}</span>
              <div className="flex md:hidden items-center gap-1">
                {(['student', 'farmer', 'professional'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void enterDemo(p)}
                    className={`rounded px-2 py-0.5 capitalize ${
                      user.demo_persona === p ? 'bg-[#142D50] text-white' : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
