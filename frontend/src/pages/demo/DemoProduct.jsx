import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Boxes, BarChart3, CheckCircle2, Factory, FileText, Gem, Receipt, ScanBarcode, Store } from 'lucide-react';
import { track } from '../../services/tracking';

const modules = [
  {
    icon: Boxes,
    title: 'Inventory & stock',
    points: ['Weight and purity-wise stock', 'Hallmark and certificate records', 'Store-to-store transfers', 'Stock audit and reconciliation'],
  },
  {
    icon: Store,
    title: 'Retail & billing',
    points: ['Fast counter billing', 'Gold exchange and buyback', 'Loyalty and savings schemes', 'Multi-store price control'],
  },
  {
    icon: Factory,
    title: 'Manufacturing',
    points: ['Karigar job-work tracking', 'Wastage and loss analysis', 'Order-wise costing', 'Quality check workflow'],
  },
  {
    icon: Receipt,
    title: 'GST & compliance',
    points: ['HSN-wise invoicing', 'e-Invoice and e-Way bill', 'GST filing reports', 'Audit trail for every change'],
  },
  {
    icon: ScanBarcode,
    title: 'Tagging & catalogue',
    points: ['Barcode and QR tags', 'Photo catalogue', 'Online store sync', 'Bulk pricing updates'],
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    points: ['Store profitability', 'Product and category mix', 'Customer purchase history', 'Live dashboards'],
  },
];

export default function DemoProduct() {
  useEffect(() => {
    track('product_page_visit', '/product', { section: 'features' });
  }, []);

  return (
    <div>
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Product</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            Choose only the modules your business needs
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-500">
            Ratnam ERP is modular. Retailers use billing and inventory. Manufacturers add job-work and costing. Groups
            add analytics and multi-company consolidation.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/demo/contact" className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-900">
              Request a walkthrough <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/demo/pricing" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
              See pricing
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-4 md:grid-cols-2">
          {modules.map(({ icon: Icon, title, points }) => (
            <div key={title} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-navy-900">{title}</h2>
                <ul className="mt-2 space-y-1.5">
                  {points.map((point) => (
                    <li key={point} className="flex items-start gap-1.5 text-xs text-slate-600">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" /> {point}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid gap-6 rounded-2xl bg-navy-950 p-8 text-white lg:grid-cols-2">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <Gem className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-xl font-bold">Weight, purity and making charges — handled.</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Every tag carries gross weight, net weight, stone weight and wastage. Billing, returns and exchange all
              use the same valuation engine, so stock and accounts always match.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              ['Wastage tracking', '₹0.4g avg'],
              ['Stock accuracy', '99.4%'],
              ['Billing time', '< 40 sec'],
              ['Stores per group', '120+'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
                <p className="mt-1 text-sm font-semibold text-white">{value}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: FileText, title: 'Data migration', text: 'We import your existing items, customers and ledgers.' },
            { icon: Store, title: 'Store rollout', text: 'Configure stores, counters and price lists with our team.' },
            { icon: BarChart3, title: 'Go live in 3 weeks', text: 'Typical rollout for a medium jewellery business.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-slate-200 p-4">
              <Icon className="h-4.5 w-4.5 text-brand-600" />
              <p className="mt-2 text-sm font-semibold text-navy-900">{title}</p>
              <p className="mt-1 text-xs text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
