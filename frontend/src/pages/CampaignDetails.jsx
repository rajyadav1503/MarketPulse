import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Building2, Plus, Target, Trash2, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { apiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  IntentBadge,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatCard,
  statusTone,
} from '../components/common/ui';
import { currency, date } from '../utils/format';

const COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6'];

export default function CampaignDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const canWrite = ['admin', 'marketing_manager'].includes(user?.role);

  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [preview, setPreview] = useState(null);
  const [selected, setSelected] = useState([]);
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [detail, stats] = await Promise.all([api.get(`/campaigns/${id}`), api.get(`/campaigns/${id}/analytics`)]);
      setData(detail.data);
      setAnalytics(stats.data.analytics);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const openTargets = async () => {
    setModal(true);
    setSelected([]);
    setPreview(null);
    setPreviewing(true);
    try {
      const campaign = data.item;
      const { data: previewData } = await api.post('/campaigns/preview-audience', {
        targetIndustry: campaign.targetIndustry,
        targetLocation: campaign.targetLocation,
        minIntentScore: campaign.minIntentScore,
        targetSize: campaign.targetSize,
      });
      const existing = new Set(data.accounts.map((a) => a.company?._id));
      const filtered = previewData.companies.filter((c) => !existing.has(c._id));
      setPreview({ ...previewData, companies: filtered, total: filtered.length });
      setSelected(filtered.map((c) => c._id));
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setPreviewing(false);
    }
  };

  const addTargets = async () => {
    if (!selected.length) return toast.error('Select at least one company');
    setSaving(true);
    try {
      await api.post(`/campaigns/${id}/targets`, { companyIds: selected });
      toast.success('Target companies added');
      setModal(false);
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const removeTarget = async (companyId) => {
    try {
      await api.delete(`/campaigns/${id}/targets/${companyId}`);
      toast.success('Company removed from campaign');
      load();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const changeStatus = async (status) => {
    try {
      await api.put(`/campaigns/${id}`, { status });
      toast.success(`Campaign marked ${status}`);
      load();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  if (loading) {
    return (
      <div>
        <Skeleton className="h-4 w-32" />
        <div className="mt-4 card p-6"><Skeleton className="h-7 w-80" /><Skeleton className="mt-3 h-3 w-2/3" /></div>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => <Card key={i} className="p-4"><Skeleton className="h-14 w-full" /></Card>)}
        </div>
      </div>
    );
  }

  if (error) {
    return <Card><ErrorState message={error} onRetry={load} /><div className="pb-6 text-center"><Link to="/campaigns" className="text-xs font-semibold text-brand-600">← Back to campaigns</Link></div></Card>;
  }

  const campaign = data.item;
  const accounts = data.accounts || [];

  return (
    <div>
      <Link to="/campaigns" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to campaigns
      </Link>

      <PageHeader
        title={campaign.name}
        subtitle={campaign.description || 'No description provided.'}
        actions={
          canWrite && (
            <>
              <Select value={campaign.status} onChange={(e) => changeStatus(e.target.value)} className="input w-auto bg-white text-xs">
                <option value="Draft">Draft</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
              </Select>
              <Button onClick={openTargets}><Plus className="h-4 w-4" /> Add target accounts</Button>
            </>
          )
        }
      >
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone={statusTone(campaign.status)}>{campaign.status}</Badge>
          {campaign.targetIndustry && <Badge tone="neutral">Industry: {campaign.targetIndustry}</Badge>}
          {campaign.targetLocation && <Badge tone="neutral">Location: {campaign.targetLocation}</Badge>}
          <Badge tone="brand">Intent ≥ {campaign.minIntentScore}</Badge>
          {campaign.targetSize?.map((size) => <Badge key={size} tone="neutral">{size}</Badge>)}
          <span className="text-xs text-slate-400">{date(campaign.startDate)} → {date(campaign.endDate)}</span>
        </div>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <StatCard label="Targeted companies" value={analytics?.totalTargetedCompanies ?? 0} icon={<Building2 className="h-4.5 w-4.5" />} />
        <StatCard label="Contacts targeted" value={analytics?.totalContactsTargeted ?? 0} icon={<Users className="h-4.5 w-4.5" />} tone="info" />
        <StatCard label="Enquiries" value={analytics?.enquiries ?? 0} icon={<Target className="h-4.5 w-4.5" />} tone="warning" />
        <StatCard label="Converted leads" value={analytics?.convertedLeads ?? 0} icon={<Target className="h-4.5 w-4.5" />} tone="success" />
        <StatCard label="Conversion rate" value={`${analytics?.conversionRate ?? 0}%`} icon={<Target className="h-4.5 w-4.5" />} tone="success" hint={`Pipeline ${currency(analytics?.pipelineValue)}`} />
      </div>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Target accounts" subtitle={`${accounts.length} companies in this audience`} action={<Badge tone="brand">{accounts.length}</Badge>} />
          {accounts.length === 0 ? (
            <EmptyState
              icon={<Building2 className="h-5 w-5" />}
              title="No target accounts"
              message="Add companies that match this campaign's audience filters."
              action={canWrite ? <Button size="sm" onClick={openTargets}><Plus className="h-3.5 w-3.5" /> Add accounts</Button> : null}
            />
          ) : (
            <div className="table-scroll">
              <table className="w-full">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="table-th">Company</th>
                    <th className="table-th hidden xl:table-cell">Industry</th>
                    <th className="table-th hidden xl:table-cell">Size</th>
                    <th className="table-th">Intent</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accounts.map((account) => (
                    <tr key={account._id} className="hover:bg-slate-50/70">
                      <td className="table-td">
                        {account.company?._id ? (
                          <Link to={`/companies/${account.company._id}`} className="font-semibold text-navy-900 hover:text-brand-600">
                            {account.company.name}
                          </Link>
                        ) : 'Deleted company'}
                      </td>
                      <td className="table-td hidden xl:table-cell">{account.company?.industry || '—'}</td>
                      <td className="table-td hidden xl:table-cell"><Badge tone="neutral">{account.company?.size || '—'}</Badge></td>
                      <td className="table-td"><IntentBadge score={account.company?.intentScore || 0} /></td>
                      <td className="table-td"><Badge tone={account.status === 'Converted' ? 'success' : account.status === 'Enquiry' ? 'warning' : 'info'}>{account.status}</Badge></td>
                      <td className="table-td text-right">
                        {canWrite && (
                          <button onClick={() => removeTarget(account.company?._id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Remove">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Audience mix" subtitle="Targeted companies by industry" />
            <div className="p-3">
              {analytics?.byIndustry?.length ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={analytics.byIndustry} dataKey="count" nameKey="industry" innerRadius={45} outerRadius={75} paddingAngle={2}>
                      {analytics.byIndustry.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12, border: '1px solid #e2e8f0' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="py-10 text-center text-xs text-slate-400">No target accounts yet.</p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Engagement" subtitle="Accounts by campaign stage" />
            <div className="p-3">
              <ResponsiveContainer width="100%" height={180}>
                <BarChart
                  data={[
                    { stage: 'Targeted', count: accounts.filter((a) => a.status === 'Targeted').length },
                    { stage: 'Engaged', count: accounts.filter((a) => a.status === 'Engaged').length },
                    { stage: 'Enquiry', count: accounts.filter((a) => a.status === 'Enquiry').length },
                    { stage: 'Converted', count: accounts.filter((a) => a.status === 'Converted').length },
                  ]}
                  margin={{ top: 8, right: 8, left: -22, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                  <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12, border: '1px solid #e2e8f0' }} />
                  <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Add target accounts"
        description="Companies matching this campaign's audience filters."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={addTargets} loading={saving}>Add {selected.length} companies</Button>
          </>
        }
      >
        {previewing ? (
          <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
        ) : preview?.companies?.length ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{preview.companies.length} matching companies</span>
              <button
                className="font-semibold text-brand-600"
                onClick={() => setSelected(selected.length === preview.companies.length ? [] : preview.companies.map((c) => c._id))}
              >
                {selected.length === preview.companies.length ? 'Clear all' : 'Select all'}
              </button>
            </div>
            <div className="max-h-80 space-y-1 overflow-y-auto">
              {preview.companies.map((company) => (
                <label key={company._id} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-100 px-3 py-2 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={selected.includes(company._id)}
                    onChange={(e) => setSelected((prev) => (e.target.checked ? [...prev, company._id] : prev.filter((x) => x !== company._id)))}
                    className="rounded border-slate-300 text-brand-600"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-navy-900">{company.name}</span>
                    <span className="block text-[11px] text-slate-500">{company.industry} · {company.location} · {company.size}</span>
                  </span>
                  <IntentBadge score={company.intentScore} />
                </label>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState title="No new matches" message="All matching companies are already in this campaign." />
        )}
      </Modal>
    </div>
  );
}
