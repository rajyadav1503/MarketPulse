import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Building2, Gem, Menu, X } from 'lucide-react';
import api from '../../services/api';
import { consumeReturning, getVisitorCompany, getSession, setVisitorCompany, track } from '../../services/tracking';
import { Button, Field, Select } from '../../components/common/ui';

const navItems = [
  { to: '/demo', label: 'Home', end: true },
  { to: '/demo/product', label: 'Product' },
  { to: '/demo/pricing', label: 'Pricing' },
  { to: '/demo/about', label: 'About' },
  { to: '/demo/contact', label: 'Contact' },
];

export default function DemoLayout() {
  const location = useLocation();
  const [companies, setCompanies] = useState([]);
  const [visitorCompany, setCompany] = useState(getVisitorCompany());
  const [identifyOpen, setIdentifyOpen] = useState(false);
  const [selected, setSelected] = useState('');
  const [customName, setCustomName] = useState('');
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => {
    api.get('/tracking/companies').then((res) => setCompanies(res.data.items)).catch(() => {});
  }, []);

  useEffect(() => {
    const session = getSession();
    // A new session after a previous one is a repeat visit.
    if (session.returning) {
      consumeReturning();
      track('repeat_visit', location.pathname, { source: 'new-session' });
    }
    if (!visitorCompany) setIdentifyOpen(true);
    setMobileNav(false);
    window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const saveIdentity = (e) => {
    e.preventDefault();
    const picked = companies.find((c) => c._id === selected);
    const company = picked || (customName.trim() ? { _id: null, name: customName.trim(), intentScore: null } : null);
    if (!company) return;
    setVisitorCompany(company);
    setCompany(company);
    setIdentifyOpen(false);
    track('homepage_visit', location.pathname, { identified: true, companyName: company.name });
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Tracking status bar */}
      <div className="bg-navy-950 px-4 py-1.5 text-center text-[11px] text-slate-300">
        <span className="inline-flex flex-wrap items-center justify-center gap-1.5">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          MarketPulse tracking is active on this demo site.
          {visitorCompany ? (
            <>
              <span className="font-semibold text-white">Company: {visitorCompany.name}</span>
              <button onClick={() => setIdentifyOpen(true)} className="underline hover:text-white">Change</button>
            </>
          ) : (
            <button onClick={() => setIdentifyOpen(true)} className="font-semibold underline hover:text-white">Identify your company</button>
          )}
        </span>
      </div>

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link to="/demo" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 text-white">
              <Gem className="h-4.5 w-4.5" />
            </span>
            <span>
              <span className="block text-sm font-bold leading-tight text-navy-900">Ratnam ERP</span>
              <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-400">Jewellery software</span>
            </span>
          </Link>

          <nav className="ml-6 hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-amber-50 text-amber-800' : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link to="/login" className="hidden rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:block">
              Sales login
            </Link>
            <Link to="/demo/contact" className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700">
              Book a demo
            </Link>
            <button className="rounded-lg p-2 text-slate-500 md:hidden" onClick={() => setMobileNav((v) => !v)} aria-label="Menu">
              {mobileNav ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {mobileNav && (
          <nav className="border-t border-slate-100 px-4 py-2 md:hidden">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {item.label}
              </NavLink>
            ))}
            <Link to="/login" className="block rounded-lg px-3 py-2 text-sm font-medium text-brand-600">Sales login</Link>
          </nav>
        )}
      </header>

      <Outlet context={{ visitorCompany, openIdentify: () => setIdentifyOpen(true) }} />

      <footer className="mt-16 border-t border-slate-200 bg-navy-950 py-10 text-slate-300">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-600 text-white"><Gem className="h-4 w-4" /></span>
              <p className="text-sm font-bold text-white">Ratnam ERP</p>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-400">
              Jewellery manufacturing, wholesale and retail software. A fictional product built for the MarketPulse demonstration.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Product</p>
            <ul className="mt-3 space-y-2 text-xs">
              <li><Link to="/demo/product" className="hover:text-white">Features</Link></li>
              <li><Link to="/demo/pricing" className="hover:text-white">Pricing</Link></li>
              <li><Link to="/demo/contact" className="hover:text-white">Book a demo</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Demo</p>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/login" className="inline-flex items-center gap-1 hover:text-white">
                  <Building2 className="h-3 w-3" /> Open MarketPulse dashboard
                </Link>
              </li>
              <li className="text-slate-500">Tracking is simulated. No IP-based identification.</li>
            </ul>
          </div>
        </div>
        <p className="mx-auto mt-8 max-w-6xl border-t border-white/10 px-4 pt-4 text-[11px] text-slate-500 sm:px-6">
          © {new Date().getFullYear()} Ratnam ERP (fictional). Built for the MarketPulse educational project.
        </p>
      </footer>

      {identifyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-pop">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-700">
              <Building2 className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-base font-bold text-navy-900">Which company are you visiting for?</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              This demo uses a simulated company identification form, not IP tracking. Your choice personalises the
              intent signals sent to MarketPulse.
            </p>
            <form onSubmit={saveIdentity} className="mt-4 space-y-3">
              <Field label="Select your company">
                <Select value={selected} onChange={(e) => setSelected(e.target.value)}>
                  <option value="">Select a company</option>
                  {companies.map((company) => (
                    <option key={company._id} value={company._id}>{company.name} — {company.location}</option>
                  ))}
                </Select>
              </Field>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="h-px flex-1 bg-slate-200" /> or enter a new company <span className="h-px flex-1 bg-slate-200" />
              </div>
              <Field label="Company name">
                <input
                  className="input"
                  value={customName}
                  onChange={(e) => {
                    setCustomName(e.target.value);
                    setSelected('');
                  }}
                  placeholder="e.g. Ganesh Jewellers"
                />
              </Field>
              <Button type="submit" className="w-full">
                Continue to website
              </Button>
              <button
                type="button"
                onClick={() => {
                  setVisitorCompany(null);
                  setCompany(null);
                  setIdentifyOpen(false);
                }}
                className="w-full text-center text-[11px] font-medium text-slate-400 hover:text-slate-600"
              >
                Continue without identifying
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
