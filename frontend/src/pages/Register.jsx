import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../services/api';
import { Button, Field, Input } from '../components/common/ui';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const change = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    setLoading(true);
    try {
      const user = await register({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        password: form.password,
      });
      toast.success(`Account created. Welcome, ${user.firstName}!`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-base font-bold text-navy-900">MarketPulse</p>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">Sales intelligence</p>
          </div>
        </div>

        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-bold text-navy-900">Create your account</h1>
          <p className="mt-1 text-sm text-slate-500">New accounts start with the Sales Representative role. An admin can change it later.</p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {error && <div className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</div>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="First name" required>
                <Input required value={form.firstName} onChange={change('firstName')} placeholder="Rohan" />
              </Field>
              <Field label="Last name" required>
                <Input required value={form.lastName} onChange={change('lastName')} placeholder="Kapoor" />
              </Field>
            </div>
            <Field label="Work email" required>
              <Input type="email" required value={form.email} onChange={change('email')} placeholder="you@company.com" />
            </Field>
            <Field label="Password" required hint="At least 6 characters">
              <Input type="password" required value={form.password} onChange={change('password')} placeholder="••••••••" />
            </Field>
            <Field label="Confirm password" required>
              <Input type="password" required value={form.confirm} onChange={change('confirm')} placeholder="••••••••" />
            </Field>
            <Button type="submit" loading={loading} className="w-full">
              Create account
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
