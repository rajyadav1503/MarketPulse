import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Award, Building2, HeartHandshake, Target, Users } from 'lucide-react';
import { track } from '../../services/tracking';

export default function DemoAbout() {
  useEffect(() => {
    track('homepage_visit', '/about', { section: 'about' });
  }, []);

  return (
    <div>
      <section className="bg-navy-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">About us</p>
          <h1 className="mt-2 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">
            We build software for the people who make and sell jewellery.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300">
            Ratnam ERP started in 2014 with one showroom in Jaipur that tracked stock in a paper register. Today we
            serve more than 1,200 jewellers across manufacturing, wholesale and retail.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: Building2, title: 'Built for jewellery', text: 'Weight, purity, making charges and hallmarking are core data, not afterthoughts.' },
            { icon: Users, title: 'Human support', text: 'Real support engineers who understand karigars, counters and GST filings.' },
            { icon: Target, title: 'Practical rollout', text: 'We migrate your data, train your team and stay through your first billing cycle.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-sm font-semibold text-navy-900">{title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold text-navy-900">Our journey</h2>
            <ol className="mt-4 space-y-4 border-l border-slate-200 pl-5">
              {[
                ['2014', 'First version launched for a single showroom in Jaipur.'],
                ['2017', 'Manufacturing and karigar job-work modules released.'],
                ['2020', 'Multi-store retail suite adopted by 400 businesses.'],
                ['2023', 'GST e-invoicing and online catalogue launched.'],
                ['2026', '1,200+ customers and a team of 180 people.'],
              ].map(([year, text]) => (
                <li key={year} className="relative">
                  <span className="absolute -left-[25px] mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500" />
                  <p className="text-xs font-bold text-amber-700">{year}</p>
                  <p className="text-xs text-slate-600">{text}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-2xl bg-slate-50 p-6">
            <h2 className="text-sm font-semibold text-navy-900">Why customers switch</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                ['1,200+', 'businesses'],
                ['180', 'team members'],
                ['22', 'cities'],
                ['4.7/5', 'customer rating'],
              ].map(([value, label]) => (
                <div key={label} className="rounded-xl bg-white p-4 shadow-sm">
                  <p className="text-lg font-bold text-navy-900">{value}</p>
                  <p className="text-[11px] text-slate-500">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 space-y-3">
              {[
                { icon: Award, text: 'Recognised by the Jewellery Manufacturing Council.' },
                { icon: HeartHandshake, text: 'Every customer gets a named success manager.' },
              ].map(({ icon: Icon, text }) => (
                <p key={text} className="flex items-start gap-2 text-xs text-slate-600">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /> {text}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-200 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-navy-900">Want to see how it would fit your business?</h2>
            <p className="mt-1 text-xs text-slate-500">Talk to our team or explore the product modules.</p>
          </div>
          <div className="flex gap-2">
            <Link to="/demo/product" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Product</Link>
            <Link to="/demo/contact" className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700">Contact us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
