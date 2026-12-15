import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Building2,
  CalendarClock,
  Download,
  Flame,
  IndianRupee,
  Megaphone,
  RefreshCw,
  Target,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { apiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, Card, CardHeader, EmptyState, IntentBadge, PageHeader, Skeleton, StatCard, statusTone } from '../components/common/ui';
import { compactNumber, currency, eventLabel, relativeTime } from '../utils/format';

const COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#14b8a6', '#64748b'];

const tooltipStyle = {
  contentStyle: { borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 8px 24px rgba(16,24,40,0.08)' },
};

function ChartCard({ title, subtitle, children, className = '', action }) {
  return (
    <Card className={className}>
      <CardHeader title={title} subtitle={subtitle} action={action} />
      <div className="px-2 py-4 sm:px-4">{children}</div>
    </Card>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/analytics/dashboard');
      setData(res.data);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const roleLabel =
    { admin: 'Administrator', sales_manager: 'Sales Manager', sales_rep: 'Sales Representative', marketing_manager: 'Marketing Manager' }[user?.role] || '';

  if (loading && !data) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle="Loading your sales intelligence..." />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-3 h-7 w-16" />
            </Card>
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-4 h-48 w-full" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-rose-600">{error}</p>
        <button onClick={load} className="mt-3 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white">
          Retry
        </button>
      </Card>
    );
  }

  const k = data?.kpis || {};
  const statCards = [
    { label: 'Total Companies', value: compactNumber(k.totalCompanies), icon: <Building2 className="h-4.5 w-4.5" />, tone: 'brand' },
    { label: 'Total Contacts', value: compactNumber(k.totalContacts), icon: <Users className="h-4.5 w-4.5" />, tone: 'info' },
    { label: 'Total Leads', value: compactNumber(k.totalLeads), icon: <Target className="h-4.5 w-4.5" />, tone: 'warning' },
    { label: 'High Intent Accounts', value: compactNumber(k.highIntentAccounts), icon: <Flame className="h-4.5 w-4.5" />, tone: 'rose' },
    { label: 'Active Campaigns', value: compactNumber(k.activeCampaigns), icon: <Megaphone className="h-4.5 w-4.5" />, tone: 'brand' },
    { label: 'Converted Leads', value: compactNumber(k.convertedLeads), icon: <UserPlus className="h-4.5 w-4.5" />, tone: 'success' },
    { label: 'Conversion Rate', value: `${k.conversionRate ?? 0}%`, icon: <TrendingUp className="h-4.5 w-4.5" />, tone: 'success' },
    { label: 'Revenue Pipeline', value: currency(k.revenuePipeline), icon: <IndianRupee className="h-4.5 w-4.5" />, tone: 'info' },
  ];

  return (
    <div>
      <PageHeader
        title={`${greeting}, ${user?.firstName || ''}`}
        subtitle={`${roleLabel} · ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}`}
        actions={
          <>
            <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <a
              href="/demo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700"
            >
              <Download className="h-3.5 w-3.5" /> Generate activity
            </a>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {statCards.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Leads by Status" subtitle="Distribution across pipeline stages">
          {data?.leadsByStatus?.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.leadsByStatus} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="count" name="Leads" radius={[6, 6, 0, 0]} fill="#4f46e5">
                  {data.leadsByStatus.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No lead data yet" message="Create leads to see the pipeline distribution." />
          )}
        </ChartCard>

        <ChartCard title="Companies by Industry" subtitle="Account mix in your workspace">
          {data?.companiesByIndustry?.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data.companiesByIndustry} dataKey="count" nameKey="industry" innerRadius={50} outerRadius={85} paddingAngle={2}>
                  {data.companiesByIndustry.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip {...tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No companies yet" message="Add companies to populate this chart." />
          )}
        </ChartCard>

        <ChartCard title="Monthly Lead Generation" subtitle="New leads created per month" className="lg:col-span-2">
          {data?.monthlyLeads?.length ? (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={data.monthlyLeads} margin={{ top: 8, right: 16, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="leadFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip {...tooltipStyle} />
                <Area type="monotone" dataKey="count" name="New leads" stroke="#4f46e5" strokeWidth={2} fill="url(#leadFill)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No leads in range" message="Monthly lead trend appears after leads are created." />
          )}
        </ChartCard>

        <ChartCard title="Campaign Performance" subtitle="Targeted accounts vs conversions">
          {data?.campaignPerformance?.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.campaignPerformance} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip {...tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="targeted" name="Targeted" fill="#c7d2fe" radius={[0, 4, 4, 0]} />
                <Bar dataKey="converted" name="Converted" fill="#4f46e5" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No campaign data" message="Create a campaign and add target accounts." />
          )}
        </ChartCard>

        <ChartCard
          title="High-Intent Companies"
          subtitle="Accounts ranked by buying intent"
          action={
            <Link to="/companies?intentClass=High" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              View all
            </Link>
          }
        >
          {data?.highIntentCompanies?.length ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data.highIntentCompanies} layout="vertical" margin={{ top: 4, right: 30, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="intentScore" name="Intent score" radius={[0, 4, 4, 0]} barSize={16}>
                  {data.highIntentCompanies.map((company, i) => (
                    <Cell key={i} fill={company.intentScore >= 70 ? '#10b981' : company.intentScore >= 40 ? '#f59e0b' : '#cbd5e1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No intent signals yet" message="Scores rise as visitors browse the demo website." />
          )}
        </ChartCard>

        <ChartCard title="Sales Representative Performance" subtitle="Pipeline value by owner">
          {data?.salesPerformance?.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.salesPerformance} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-15} textAnchor="end" height={50} />
                <YAxis tickFormatter={(v) => compactNumber(v)} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip {...tooltipStyle} formatter={(value, name) => [name === 'pipeline' ? currency(value) : value, name === 'pipeline' ? 'Pipeline' : name]} />
                <Bar dataKey="pipeline" name="Pipeline" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No sales activity" message="Assign leads to representatives to see performance." />
          )}
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Recent Website Activity" subtitle="Live intent signals" action={<Link to="/companies" className="text-xs font-semibold text-brand-600">Companies</Link>} />
          <div className="divide-y divide-slate-100">
            {data?.recentActivities?.length ? (
              data.recentActivities.map((activity) => (
                <div key={activity._id} className="flex gap-3 px-5 py-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                    <Activity className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-navy-900">{eventLabel(activity.eventType)}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {activity.company?.name || 'Unknown company'} · {relativeTime(activity.occurredAt)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState title="No activity yet" message="Open the demo site to create tracking events." />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent Leads" subtitle="Latest opportunities" action={<Link to="/leads" className="text-xs font-semibold text-brand-600">View all</Link>} />
          <div className="divide-y divide-slate-100">
            {data?.recentLeads?.length ? (
              data.recentLeads.map((lead) => (
                <div key={lead._id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-navy-900">{lead.title}</p>
                    <p className="truncate text-[11px] text-slate-500">{lead.company?.name} · {currency(lead.dealValue)}</p>
                  </div>
                  <Badge tone={statusTone(lead.status)}>{lead.status}</Badge>
                </div>
              ))
            ) : (
              <EmptyState title="No leads yet" message="Create your first lead to start tracking." />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Upcoming Tasks" subtitle="Follow-ups and reminders" action={<Link to="/tasks" className="text-xs font-semibold text-brand-600">View all</Link>} />
          <div className="divide-y divide-slate-100">
            {data?.upcomingTasks?.length ? (
              data.upcomingTasks.map((task) => {
                const overdue = new Date(task.dueDate) < new Date();
                return (
                  <div key={task._id} className="flex items-start gap-3 px-5 py-3">
                    <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${overdue ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}>
                      <CalendarClock className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-navy-900">{task.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(task.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} · {task.company?.name || 'Internal'}
                      </p>
                    </div>
                    <Badge tone={overdue ? 'danger' : statusTone(task.priority)}>{overdue ? 'Overdue' : task.priority}</Badge>
                  </div>
                );
              })
            ) : (
              <EmptyState title="No pending tasks" message="You are all caught up." />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
