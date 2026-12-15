import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Lock, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../services/api';
import { Button, Field, Input } from '../components/common/ui';

const demoAccounts = [
  { label: 'Admin', email: 'admin@marketpulse.io', password: 'Admin@123' },
  { label: 'Sales Manager', email: 'manager@marketpulse.io', password: 'Manager@123' },
  { label: 'Sales Rep', email: 'rep@marketpulse.io', password: 'Rep@123456' },
  { label: 'Marketing', email: 'marketing@marketpulse.io', password: 'Marketing@123' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.firstName}`);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-navy-950 p-12 lg:flex lg:flex-col">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand-600/25 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-base font-bold text-white">MarketPulse</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Sales intelligence</p>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-lg">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-brand-200">
            Build. Analyze. Prioritize. Convert.
          </p>
          <h1 className="text-4xl font-bold leading-tight text-white">
            Know which accounts are ready to buy.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            MarketPulse scores buyer intent from real website activity, highlights high-potential jewellery
            manufacturers, and tells your sales team exactly who to call first.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4">
            {[
              ['Intent signals', '6 event types'],
              ['Accounts', 'End-to-end CRM'],
              ['Alerts', 'Real-time'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-sm font-semibold text-white">{value}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">Educational B2B SaaS demonstration project.</p>
      </div>

      <div className="flex items-center justify-center bg-slate-50 px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <p className="text-lg font-bold text-navy-900">MarketPulse</p>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-navy-900">Sign in to your workspace</h2>
          <p className="mt-1.5 text-sm text-slate-500">Use a demo account below or your own credentials.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {error && <div className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</div>}
            <Field label="Work email" required>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="email"
                  required
                  className="input pl-9"
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </Field>
            <Field label="Password" required>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="password"
                  required
                  className="input pl-9"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            </Field>
            <Button type="submit" loading={loading} className="w-full" size="lg">
              Sign in <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Demo accounts</p>
            <div className="flex flex-wrap gap-1.5">
              {demoAccounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => setForm({ email: account.email, password: account.password })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                >
                  {account.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            New here?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
              Create an account
            </Link>
          </p>
          <p className="mt-2 text-center text-xs text-slate-400">
            Want to see the tracking workflow?{' '}
            <Link to="/demo" className="font-medium text-slate-600 hover:text-brand-600">
              Visit the demo website
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
