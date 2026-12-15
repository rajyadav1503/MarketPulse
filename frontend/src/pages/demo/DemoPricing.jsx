import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, Sparkles } from 'lucide-react';
import { track } from '../../services/tracking';

const plans = [
  {
    name: 'Starter',
    price: '₹4,999',
    period: '/month',
    description: 'For a single showroom getting started.',
    features: ['1 store, 3 users', 'Billing & inventory', 'GST invoices', 'Daily reports', 'Email support'],
  },
  {
    name: 'Growth',
    price: '₹12,999',
    period: '/month',
    description: 'For multi-store retailers and wholesalers.',
    features: ['5 stores, 20 users', 'All Starter features', 'Manufacturing & job-work', 'Loyalty schemes', 'Priority support', 'Barcode tagging'],
    popular: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    description: 'For jewellery groups and exporters.',
    features: ['Unlimited stores & users', 'All Growth features', 'Multi-company consolidation', 'Custom reports', 'Dedicated success manager', 'On-site training'],
  },
];

export default function DemoPricing() {
  useEffect(() => {
    track('pricing_page_visit', '/pricing', { section: 'plans' });
  }, []);

  return (
    <div>
      <section className="bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-14 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Pricing</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">Simple plans for every jewellery business</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-500">
            All plans include GST invoicing, inventory and onboarding. No setup fee for annual billing.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-card ${
                plan.popular ? 'border-amber-400 ring-2 ring-amber-100' : 'border-slate-200'
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-navy-950">
                  <Sparkles className="h-3 w-3" /> Most popular
                </span>
              )}
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{plan.name}</h2>
              <p className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-navy-900">{plan.price}</span>
                <span className="text-xs text-slate-500">{plan.period}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">{plan.description}</p>
              <ul className="mt-5 flex-1 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-xs text-slate-600">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" /> {feature}
                  </li>
                ))}
              </ul>
              <Link
                to="/demo/contact"
                className={`mt-6 rounded-lg px-4 py-2.5 text-center text-sm font-semibold ${
                  plan.popular ? 'bg-amber-600 text-white hover:bg-amber-700' : 'bg-navy-950 text-white hover:bg-navy-900'
                }`}
              >
                {plan.name === 'Enterprise' ? 'Talk to sales' : 'Start free trial'}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-navy-900">Need a detailed comparison?</h2>
            <p className="mt-1 text-xs text-slate-500">Download the ERP brochure with module and pricing details.</p>
          </div>
          <a
            href="/brochure/jewellery-erp.pdf"
            download
            onClick={() => track('brochure_download', '/brochure/jewellery-erp.pdf', { source: 'pricing' })}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" /> Download brochure
          </a>
        </div>

        <div className="mt-8 overflow-x-auto">
          <table className="w-full rounded-xl border border-slate-200 bg-white text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Capability</th>
                <th className="px-4 py-3">Starter</th>
                <th className="px-4 py-3">Growth</th>
                <th className="px-4 py-3">Enterprise</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600">
              {[
                ['Stores included', '1', '5', 'Unlimited'],
                ['Users', '3', '20', 'Unlimited'],
                ['Manufacturing module', '—', 'Included', 'Included'],
                ['Multi-company consolidation', '—', '—', 'Included'],
                ['Support', 'Email', 'Priority', 'Dedicated manager'],
              ].map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (
                    <td key={i} className={`px-4 py-2.5 ${i === 0 ? 'font-medium text-slate-700' : ''}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
