import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Building2, CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { Button, Field, Input, Select, Textarea } from '../../components/common/ui';
import { sendEnquiry } from '../../services/tracking';

export default function DemoContact() {
  const { visitorCompany, openIdentify } = useOutletContext() || {};
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    jobTitle: '',
    companyName: visitorCompany?.name || '',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const data = await sendEnquiry({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        jobTitle: form.jobTitle,
        companyName: form.companyName,
        message: form.message,
      });
      setResult(data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not submit the enquiry. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Contact</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy-900">Book a demo of Ratnam ERP</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Tell us about your business. A jewellery ERP specialist will respond within one working day.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card lg:col-span-2">
          {result ? (
            <div className="py-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-lg font-bold text-navy-900">Thank you! Your enquiry is recorded.</h2>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-500">
                {result.message} A contact record and lead were created in MarketPulse for{' '}
                <span className="font-semibold text-slate-700">{result.company?.name}</span>. Intent score is now{' '}
                <span className="font-semibold text-slate-700">{result.company?.intentScore} ({result.company?.intentClass})</span>.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <a href="/login" className="rounded-lg bg-navy-950 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900">
                  Open MarketPulse dashboard
                </a>
                <button
                  onClick={() => {
                    setResult(null);
                    setForm({ ...form, message: '' });
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Send another enquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              {error && <div className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-700 sm:col-span-2">{error}</div>}
              <Field label="First name" required>
                <Input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="Ananya" />
              </Field>
              <Field label="Last name">
                <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Iyer" />
              </Field>
              <Field label="Work email" required>
                <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@company.com" />
              </Field>
              <Field label="Phone">
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
              </Field>
              <Field label="Company" required>
                <Input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Your jewellery business" />
              </Field>
              <Field label="Job title">
                <Input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} placeholder="Operations Head" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="What would you like to see?">
                  <Textarea
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="We run 6 showrooms and want billing, inventory and GST in one system..."
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" loading={sending} className="w-full sm:w-auto">
                  Submit enquiry
                </Button>
                <p className="mt-2 text-[11px] text-slate-400">
                  This creates a contact, website activity and lead in MarketPulse — a live demonstration of intent tracking.
                </p>
              </div>
            </form>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="text-sm font-semibold text-navy-900">Sales office</h2>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
              <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 text-amber-600" /> 4th Floor, Gem Tower, Jaipur, Rajasthan 302001</li>
              <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-amber-600" /> +91 141 400 8899</li>
              <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-amber-600" /> hello@ratnamerp.example.com</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-900">
              <Building2 className="h-4 w-4 text-brand-600" /> Demo tracking
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Your browser stores a random visitor ID and a session ID. Identifying your company links events to that
              account so MarketPulse can score its intent.
            </p>
            <p className="mt-2 text-xs text-slate-600">
              Current company: <span className="font-semibold text-navy-900">{visitorCompany?.name || 'Not identified'}</span>
            </p>
            <button onClick={openIdentify} className="mt-3 text-xs font-semibold text-brand-600 hover:underline">
              Change company
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
