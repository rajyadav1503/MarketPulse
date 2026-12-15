import { useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Boxes,
  CheckCircle2,
  Download,
  FileText,
  Gem,
  Globe2,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { track } from '../../services/tracking';
import { Button } from '../../components/common/ui';

const features = [
  { icon: Boxes, title: 'Inventory control', text: 'Track gold, diamond and silver stock with weight, purity and hallmark details.' },
  { icon: Store, title: 'Retail POS', text: 'Fast billing across stores with schemes, loyalty and exchange handling.' },
  { icon: Truck, title: 'Manufacturing', text: 'Job-work, karigar tracking and wastage analysis for every order.' },
  { icon: FileText, title: 'GST compliance', text: 'HSN-wise invoicing, e-invoicing and automatic GST reports.' },
  { icon: BarChart3, title: 'Business analytics', text: 'Store, product and customer profitability in real time.' },
  { icon: ShieldCheck, title: 'Audit-ready', text: 'Role-based access, approvals and a complete audit trail.' },
];

const stats = [
  ['1,200+', 'jewellery businesses'],
  ['18', 'states covered'],
  ['₹4,800 Cr', 'billing processed yearly'],
  ['99.9%', 'uptime'],
];

export default function DemoHome() {
  const { visitorCompany } = useOutletContext() || {};

  useEffect(() => {
    track('homepage_visit', '/', { section: 'hero' });
  }, []);

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-brand-900 text-white">
        <div className="absolute -right-24 top-0 h-96 w-96 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="absolute -left-20 bottom-0 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-amber-200">
              <Sparkles className="h-3.5 w-3.5" /> Built for jewellery businesses
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              One ERP for your showroom, factory and online store.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Ratnam ERP brings inventory, billing, manufacturing, compliance and analytics into one system — so you
              always know what is selling, what is in stock and where your margin is going.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/demo/contact" className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-navy-950 hover:bg-amber-400">
                Book a free demo <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/demo/product" className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
                Explore features
              </Link>
            </div>
            {visitorCompany && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs text-slate-200">
                <Globe2 className="h-3.5 w-3.5" /> Showing content for <span className="font-semibold text-white">{visitorCompany.name}</span>
              </p>
            )}
            <ul className="mt-8 grid max-w-md grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-300">
              {['GST-ready invoicing', 'Multi-store inventory', 'Karigar job-work', 'Live dashboards'].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 shadow-2xl backdrop-blur">
              <div className="rounded-xl bg-white p-4 text-slate-800">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500">Today · Store performance</p>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">Live</span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[
                    ['Sales', '₹18.4L', '+12%'],
                    ['Orders', '146', '+8%'],
                    ['Gold sold', '842g', '+4%'],
                  ].map(([label, value, delta]) => (
                    <div key={label} className="rounded-lg bg-slate-50 p-2.5">
                      <p className="text-[10px] text-slate-500">{label}</p>
                      <p className="mt-0.5 text-sm font-bold text-navy-900">{value}</p>
                      <p className="text-[10px] font-medium text-emerald-600">{delta}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex h-32 items-end gap-2">
                  {[38, 52, 44, 61, 72, 58, 80, 68, 86, 74, 92, 88].map((height, i) => (
                    <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-amber-500 to-amber-300" style={{ height: `${height}%` }} />
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span>
                </div>
                <div className="mt-4 rounded-lg border border-slate-100 p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Top category</p>
                  <p className="mt-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                    Diamond rings <span className="text-emerald-600">₹6.2L</span>
                  </p>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-5 hidden items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-xl sm:flex">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><ShieldCheck className="h-4 w-4" /></span>
              <div>
                <p className="text-[10px] text-slate-500">GST filing</p>
                <p className="text-xs font-semibold text-navy-900">Ready to submit</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:grid-cols-4">
          {stats.map(([value, label]) => (
            <div key={label} className="text-center">
              <p className="text-xl font-bold text-navy-900 sm:text-2xl">{value}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-4 pt-6 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Product</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">Everything a jewellery business runs on</h2>
          <p className="mt-2 text-sm text-slate-500">Replace spreadsheets, disconnected billing tools and manual stock registers.</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-navy-900">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 rounded-2xl bg-slate-50 p-6 sm:p-8 lg:grid-cols-3">
          {[
            { icon: Globe2, title: 'Visit the site', text: 'Browse pages as a visitor and identify your company.' },
            { icon: BellRing, title: 'Intent is scored', text: 'MarketPulse records each event and updates your intent score.' },
            { icon: Users, title: 'Sales prioritises', text: 'High-intent accounts are assigned and flagged to the sales team.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-navy-900">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-navy-950 p-8 text-white sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold">Ready to see Ratnam ERP in action?</h2>
            <p className="mt-1 text-xs text-slate-300">Download the brochure or talk to our team.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/brochure/jewellery-erp.pdf"
              download
              onClick={() => track('brochure_download', '/brochure/jewellery-erp.pdf', { source: 'home-cta' })}
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              <Download className="h-4 w-4" /> Brochure
            </a>
            <Link to="/demo/contact" className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-navy-950 hover:bg-amber-400">
              Book a demo
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
