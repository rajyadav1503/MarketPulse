import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Megaphone, Plus, Search, Trash2, Users } from 'lucide-react';
import api, { apiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import useDebounce from '../hooks/useDebounce';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  Textarea,
  statusTone,
} from '../components/common/ui';
import { date, dateInput } from '../utils/format';

const emptyForm = {
  name: '',
  description: '',
  targetIndustry: '',
  targetLocation: '',
  minIntentScore: 0,
  targetSize: [],
  startDate: '',
  endDate: '',
  status: 'Draft',
};

export default function Campaigns() {
  const { user } = useAuth();
  const canWrite = ['admin', 'marketing_manager'].includes(user?.role);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 400);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [preview, setPreview] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [selected, setSelected] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/campaigns', { params: { page, limit: 9, search: debounced || undefined, status: statusFilter || undefined } });
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, debounced, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debounced, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setPreview(null);
    setSelected([]);
    setModal(true);
  };

  const openEdit = (campaign) => {
    setEditing(campaign);
    setForm({
      name: campaign.name,
      description: campaign.description || '',
      targetIndustry: campaign.targetIndustry || '',
      targetLocation: campaign.targetLocation || '',
      minIntentScore: campaign.minIntentScore || 0,
      targetSize: campaign.targetSize || [],
      startDate: dateInput(campaign.startDate),
      endDate: dateInput(campaign.endDate),
      status: campaign.status,
    });
    setPreview(null);
    setSelected([]);
    setModal(true);
  };

  const runPreview = async () => {
    setPreviewing(true);
    try {
      const { data } = await api.post('/campaigns/preview-audience', form);
      setPreview(data);
      setSelected(data.companies.map((c) => c._id));
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setPreviewing(false);
    }
  };

  const toggleSize = (size) => {
    setForm((prev) => ({
      ...prev,
      targetSize: prev.targetSize.includes(size) ? prev.targetSize.filter((s) => s !== size) : [...prev.targetSize, size],
    }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Campaign name is required');
    setSaving(true);
    try {
      const payload = { ...form, minIntentScore: Number(form.minIntentScore) || 0 };
      if (editing) {
        await api.put(`/campaigns/${editing._id}`, payload);
        if (preview && selected.length) await api.post(`/campaigns/${editing._id}/targets`, { companyIds: selected });
        toast.success('Campaign updated');
      } else {
        const { data } = await api.post('/campaigns', payload);
        if (selected.length) await api.post(`/campaigns/${data.item._id}/targets`, { companyIds: selected });
        toast.success('Campaign created');
      }
      setModal(false);
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const archive = async () => {
    setDeleting(true);
    try {
      await api.delete(`/campaigns/${confirm._id}`);
      toast.success('Campaign archived');
      setConfirm(null);
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Campaigns"
        subtitle="Define target audiences from real firmographic and intent data."
        actions={canWrite && <Button onClick={openCreate}><Plus className="h-4 w-4" /> New Campaign</Button>}
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search campaigns..." className="input bg-white pl-9" />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto bg-white">
          <option value="">All statuses</option>
          <option value="Draft">Draft</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
        </Select>
      </div>

      {error ? (
        <Card><ErrorState message={error} onRetry={load} /></Card>
      ) : loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="mt-3 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-2/3" />
              <Skeleton className="mt-5 h-16 w-full" />
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Megaphone className="h-5 w-5" />}
            title="No campaigns yet"
            message="Create a campaign to target the right accounts automatically."
            action={canWrite ? <Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> New campaign</Button> : null}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((campaign) => (
            <Card key={campaign._id} className="flex flex-col p-5 transition hover:shadow-pop">
              <div className="flex items-start justify-between gap-2">
                <Link to={`/campaigns/${campaign._id}`} className="text-sm font-bold leading-snug text-navy-900 hover:text-brand-600">
                  {campaign.name}
                </Link>
                <Badge tone={statusTone(campaign.status)}>{campaign.status}</Badge>
              </div>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">{campaign.description || 'No description provided.'}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {campaign.targetIndustry && <Badge tone="neutral">{campaign.targetIndustry}</Badge>}
                {campaign.targetLocation && <Badge tone="neutral">{campaign.targetLocation}</Badge>}
                {campaign.targetSize?.map((size) => <Badge key={size} tone="neutral">{size}</Badge>)}
                <Badge tone="brand">Intent ≥ {campaign.minIntentScore}</Badge>
              </div>

              <div className="mt-auto grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center">
                <div>
                  <p className="text-sm font-bold text-navy-900">{campaign.stats?.targeted || 0}</p>
                  <p className="text-[10px] text-slate-500">Accounts</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-navy-900">{campaign.stats?.enquiries || 0}</p>
                  <p className="text-[10px] text-slate-500">Enquiries</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-navy-900">{campaign.stats?.converted || 0}</p>
                  <p className="text-[10px] text-slate-500">Converted</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <p className="text-[11px] text-slate-400">{date(campaign.startDate)} → {date(campaign.endDate)}</p>
                <div className="flex items-center gap-1">
                  <Link to={`/campaigns/${campaign._id}`} className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50">Open</Link>
                  {canWrite && (
                    <button onClick={() => openEdit(campaign)} className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100">Edit</button>
                  )}
                  {canWrite && (
                    <button onClick={() => setConfirm(campaign)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Archive">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {meta && items.length > 0 && (
        <Card className="mt-4">
          <Pagination meta={meta} onPage={setPage} />
        </Card>
      )}

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? 'Edit campaign' : 'Create campaign'}
        description="Audience filters identify matching companies from your account database."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={save} loading={saving}>{editing ? 'Save changes' : 'Create campaign'}</Button>
          </>
        }
      >
        <form onSubmit={save} className="space-y-4">
          <Field label="Campaign name" required>
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Jewellery ERP - India Q3 Push" />
          </Field>
          <Field label="Description">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What is this campaign about?" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Target industry">
              <Input value={form.targetIndustry} onChange={(e) => setForm({ ...form, targetIndustry: e.target.value })} placeholder="Jewellery" />
            </Field>
            <Field label="Target location">
              <Input value={form.targetLocation} onChange={(e) => setForm({ ...form, targetLocation: e.target.value })} placeholder="India" />
            </Field>
            <Field label="Minimum intent score" hint={`${form.minIntentScore} or higher`}>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={form.minIntentScore}
                onChange={(e) => setForm({ ...form, minIntentScore: e.target.value })}
                className="mt-2 w-full accent-brand-600"
              />
            </Field>
            <Field label="Target company size">
              <div className="flex gap-2">
                {['Small', 'Medium', 'Large'].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => toggleSize(size)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      form.targetSize.includes(size) ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-600'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Start date">
              <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </Field>
            <Field label="End date">
              <Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="Draft">Draft</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
              </Select>
            </Field>
          </div>

          {canWrite && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-navy-900">Target audience preview</p>
                  <p className="text-[11px] text-slate-500">
                    {preview ? `${preview.total} companies match · ${preview.contactCount} contacts reachable` : 'Run a preview to select matching companies.'}
                  </p>
                </div>
                <Button type="button" size="sm" variant="secondary" onClick={runPreview} loading={previewing}>
                  <Users className="h-3.5 w-3.5" /> Preview
                </Button>
              </div>
              {preview && (
                <div className="mt-3 max-h-56 space-y-1 overflow-y-auto">
                  {preview.companies.map((company) => (
                    <label key={company._id} className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={selected.includes(company._id)}
                        onChange={(e) =>
                          setSelected((prev) => (e.target.checked ? [...prev, company._id] : prev.filter((id) => id !== company._id)))
                        }
                        className="rounded border-slate-300 text-brand-600"
                      />
                      <span className="flex-1 truncate text-slate-700">{company.name}</span>
                      <span className="text-slate-400">{company.industry} · {company.size}</span>
                      <Badge tone={company.intentScore >= 70 ? 'success' : company.intentScore >= 40 ? 'warning' : 'neutral'}>{company.intentScore}</Badge>
                    </label>
                  ))}
                  {preview.companies.length === 0 && <p className="py-3 text-center text-xs text-slate-400">No companies match these filters.</p>}
                </div>
              )}
              {preview && selected.length > 0 && <p className="mt-2 text-[11px] font-medium text-brand-700">{selected.length} companies selected</p>}
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Archive campaign"
        message={`Archive "${confirm?.name}"? It will be marked Completed.`}
        confirmLabel="Archive"
        loading={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={archive}
      />
    </div>
  );
}
