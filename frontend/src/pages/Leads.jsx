import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { LayoutGrid, List, Pencil, Plus, Search, Target, Trash2 } from 'lucide-react';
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
  TableSkeleton,
  Tabs,
  Textarea,
  statusTone,
} from '../components/common/ui';
import { currency, date, dateInput } from '../utils/format';

const STATUSES = ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost'];
const SOURCES = ['Website', 'Cold Call', 'Referral', 'Event', 'Campaign', 'Email', 'Other'];
const COLUMN_TONE = {
  New: 'border-t-sky-400',
  Contacted: 'border-t-brand-400',
  Qualified: 'border-t-violet-400',
  Proposal: 'border-t-amber-400',
  Negotiation: 'border-t-orange-400',
  Converted: 'border-t-emerald-500',
  Lost: 'border-t-rose-400',
};

const emptyForm = {
  title: '',
  company: '',
  contact: '',
  assignedTo: '',
  source: 'Website',
  status: 'New',
  dealValue: '',
  followUpDate: '',
  notes: '',
};

export default function Leads() {
  const { user } = useAuth();
  const canWrite = ['admin', 'sales_manager', 'sales_rep'].includes(user?.role);
  const canDelete = ['admin', 'sales_manager'].includes(user?.role);

  const [view, setView] = useState('table');
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 400);
  const [statusFilter, setStatusFilter] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pipeline, setPipeline] = useState([]);
  const [pipelineLoading, setPipelineLoading] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [reps, setReps] = useState([]);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [moving, setMoving] = useState(null);

  const showOwnerFilter = ['admin', 'sales_manager'].includes(user?.role);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/leads', {
        params: {
          page,
          limit: 10,
          search: debounced || undefined,
          status: statusFilter || undefined,
          assignedTo: ownerFilter || undefined,
        },
      });
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, debounced, statusFilter, ownerFilter]);

  const loadPipeline = useCallback(async () => {
    setPipelineLoading(true);
    try {
      const { data } = await api.get('/leads/meta/pipeline', { params: { assignedTo: ownerFilter || undefined } });
      setPipeline(data.items);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setPipelineLoading(false);
    }
  }, [ownerFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debounced, statusFilter, ownerFilter]);

  useEffect(() => {
    if (view === 'pipeline') loadPipeline();
  }, [view, loadPipeline]);

  useEffect(() => {
    api.get('/companies', { params: { limit: 100, sortBy: 'name', order: 'asc' } }).then((res) => setCompanies(res.data.items)).catch(() => {});
    if (showOwnerFilter) api.get('/users', { params: { all: true } }).then((res) => setReps(res.data.items.filter((u) => u.role === 'sales_rep' || u.role === 'sales_manager'))).catch(() => {});
  }, [showOwnerFilter]);

  useEffect(() => {
    if (!form.company) return setContacts([]);
    api.get('/contacts', { params: { company: form.company, limit: 100 } })
      .then((res) => setContacts(res.data.items))
      .catch(() => setContacts([]));
  }, [form.company]);

  const openCreate = (presetStatus = 'New') => {
    setEditing(null);
    setForm({ ...emptyForm, status: presetStatus });
    setModal(true);
  };

  const openEdit = (lead) => {
    setEditing(lead);
    setForm({
      title: lead.title,
      company: lead.company?._id || lead.company || '',
      contact: lead.contact?._id || lead.contact || '',
      assignedTo: lead.assignedTo?._id || lead.assignedTo || '',
      source: lead.source,
      status: lead.status,
      dealValue: lead.dealValue || '',
      followUpDate: dateInput(lead.followUpDate),
      notes: '',
    });
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.company) return toast.error('Select a company');
    setSaving(true);
    try {
      const payload = {
        ...form,
        dealValue: Number(form.dealValue) || 0,
        contact: form.contact || null,
        assignedTo: form.assignedTo || null,
        followUpDate: form.followUpDate || null,
        notes: form.notes || undefined,
      };
      if (editing) {
        await api.put(`/leads/${editing._id}`, payload);
        toast.success('Lead updated');
      } else {
        await api.post('/leads', payload);
        toast.success('Lead created');
      }
      setModal(false);
      load();
      if (view === 'pipeline') loadPipeline();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const moveLead = async (lead, status) => {
    setMoving(lead._id);
    try {
      await api.put(`/leads/${lead._id}`, { status });
      toast.success(`${lead.title} moved to ${status}`);
      loadPipeline();
      if (view === 'table') load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setMoving(null);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/leads/${confirm._id}`);
      toast.success('Lead deleted');
      setConfirm(null);
      load();
      if (view === 'pipeline') loadPipeline();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setDeleting(false);
    }
  };

  const grouped = useMemo(() => {
    const map = Object.fromEntries(STATUSES.map((s) => [s, []]));
    pipeline.forEach((lead) => {
      if (map[lead.status]) map[lead.status].push(lead);
    });
    return map;
  }, [pipeline]);

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle="Track every opportunity from first contact to closed deal."
        actions={
          canWrite && (
            <Button onClick={() => openCreate()}>
              <Plus className="h-4 w-4" /> New Lead
            </Button>
          )
        }
      >
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Tabs value={view} onChange={setView} tabs={[{ value: 'table', label: 'Table' }, { value: 'pipeline', label: 'Pipeline' }]} />
          <span className="text-xs text-slate-400">
            {view === 'table' ? <List className="inline h-3.5 w-3.5" /> : <LayoutGrid className="inline h-3.5 w-3.5" />} {view === 'table' ? 'List view' : 'Kanban pipeline'}
          </span>
        </div>
      </PageHeader>

      {view === 'table' ? (
        <Card>
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search leads by title..." className="input pl-9" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto">
                <option value="">All statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </Select>
              {showOwnerFilter && (
                <Select value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} className="input w-auto">
                  <option value="">All representatives</option>
                  {reps.map((rep) => (
                    <option key={rep._id} value={rep._id}>{rep.firstName} {rep.lastName}</option>
                  ))}
                </Select>
              )}
            </div>
          </div>

          {error ? (
            <ErrorState message={error} onRetry={load} />
          ) : loading ? (
            <TableSkeleton rows={7} cols={6} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Target className="h-5 w-5" />}
              title="No leads found"
              message="Create a lead or adjust your filters."
              action={canWrite ? <Button size="sm" onClick={() => openCreate()}><Plus className="h-3.5 w-3.5" /> New lead</Button> : null}
            />
          ) : (
            <>
              <div className="table-scroll hidden md:block">
                <table className="w-full">
                  <thead className="bg-slate-50/80">
                    <tr>
                      <th className="table-th">Lead</th>
                      <th className="table-th">Company</th>
                      <th className="table-th hidden xl:table-cell">Contact</th>
                      <th className="table-th">Value</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Owner</th>
                      <th className="table-th hidden xl:table-cell">Follow-up</th>
                      <th className="table-th text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((lead) => (
                      <tr key={lead._id} className="hover:bg-slate-50/70">
                        <td className="table-td">
                          <p className="font-semibold text-navy-900">{lead.title}</p>
                          <p className="text-[11px] text-slate-400">Source: {lead.source}</p>
                        </td>
                        <td className="table-td">
                          <p className="font-medium text-slate-700">{lead.company?.name || '—'}</p>
                          <p className="text-[11px] text-slate-400">{lead.company?.industry}</p>
                        </td>
                        <td className="table-td hidden text-slate-600 xl:table-cell">
                          {lead.contact ? (
                            <>
                              <p>{lead.contact.firstName} {lead.contact.lastName}</p>
                              <p className="text-[11px] text-slate-400">{lead.contact.designation}</p>
                            </>
                          ) : '—'}
                        </td>
                        <td className="table-td whitespace-nowrap font-semibold">{currency(lead.dealValue)}</td>
                        <td className="table-td">
                          <Select
                            value={lead.status}
                            disabled={!canWrite || moving === lead._id}
                            onChange={(e) => moveLead(lead, e.target.value)}
                            className="input w-auto py-1 text-xs"
                          >
                            {STATUSES.map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </Select>
                        </td>
                        <td className="table-td text-slate-500">
                          {lead.assignedTo ? `${lead.assignedTo.firstName} ${lead.assignedTo.lastName}` : 'Unassigned'}
                        </td>
                        <td className="table-td hidden text-slate-500 xl:table-cell">{date(lead.followUpDate)}</td>
                        <td className="table-td">
                          <div className="flex items-center justify-end gap-1">
                            {canWrite && (
                              <button onClick={() => openEdit(lead)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600" title="Edit">
                                <Pencil className="h-4 w-4" />
                              </button>
                            )}
                            {canDelete && (
                              <button onClick={() => setConfirm(lead)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {items.map((lead) => (
                  <button key={lead._id} onClick={() => openEdit(lead)} className="block w-full px-4 py-3 text-left hover:bg-slate-50">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-navy-900">{lead.title}</p>
                        <p className="text-xs text-slate-500">{lead.company?.name} · {currency(lead.dealValue)}</p>
                      </div>
                      <Badge tone={statusTone(lead.status)}>{lead.status}</Badge>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
          {meta && items.length > 0 && <Pagination meta={meta} onPage={setPage} />}
        </Card>
      ) : (
        <div className="overflow-x-auto pb-4">
          {pipelineLoading ? (
            <Card className="p-8"><TableSkeleton rows={4} cols={4} /></Card>
          ) : (
            <div className="flex gap-3" style={{ minWidth: `${STATUSES.length * 264}px` }}>
              {STATUSES.map((status) => (
                <div key={status} className={`w-64 shrink-0 rounded-xl border-t-4 bg-slate-100/70 ${COLUMN_TONE[status]}`}>
                  <div className="flex items-center justify-between px-3 py-2.5">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-600">{status}</p>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500">{grouped[status].length}</span>
                  </div>
                  <div className="max-h-[calc(100vh-320px)] space-y-2 overflow-y-auto px-2 pb-3">
                    {grouped[status].length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-300 py-6 text-center text-[11px] text-slate-400">No leads</p>
                    ) : (
                      grouped[status].map((lead) => (
                        <div key={lead._id} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:shadow-md">
                          <p className="text-xs font-semibold leading-snug text-navy-900">{lead.title}</p>
                          <p className="mt-1 truncate text-[11px] text-slate-500">{lead.company?.name}</p>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-700">{currency(lead.dealValue)}</span>
                            {lead.company?.intentScore >= 70 && <Badge tone="success">High intent</Badge>}
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                            <span className="truncate text-[10px] text-slate-400">
                              {lead.assignedTo ? `${lead.assignedTo.firstName} ${lead.assignedTo.lastName}` : 'Unassigned'}
                            </span>
                            <button onClick={() => openEdit(lead)} className="text-[10px] font-semibold text-brand-600 hover:underline">Open</button>
                          </div>
                          {canWrite && (
                            <Select
                              value={lead.status}
                              disabled={moving === lead._id}
                              onChange={(e) => moveLead(lead, e.target.value)}
                              className="input mt-2 py-1 text-[11px]"
                              aria-label="Move lead"
                            >
                              {STATUSES.map((s) => (
                                <option key={s} value={s}>Move to {s}</option>
                              ))}
                            </Select>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? 'Edit lead' : 'Create lead'}
        description="Leads connect companies, contacts, owners and pipeline value."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={save} loading={saving}>{editing ? 'Save changes' : 'Create lead'}</Button>
          </>
        }
      >
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Lead title" required>
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="ERP rollout for 42 retail stores" />
            </Field>
          </div>
          <Field label="Company" required>
            <Select required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value, contact: '' })}>
              <option value="">Select company</option>
              {companies.map((company) => (
                <option key={company._id} value={company._id}>{company.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Contact">
            <Select value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} disabled={!form.company}>
              <option value="">No contact</option>
              {contacts.map((contact) => (
                <option key={contact._id} value={contact._id}>{contact.firstName} {contact.lastName} — {contact.designation}</option>
              ))}
            </Select>
          </Field>
          <Field label="Assigned representative">
            <Select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} disabled={user?.role === 'sales_rep'}>
              <option value="">Auto assign</option>
              {reps.map((rep) => (
                <option key={rep._id} value={rep._id}>{rep.firstName} {rep.lastName}</option>
              ))}
            </Select>
          </Field>
          <Field label="Lead source">
            <Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
              {SOURCES.map((source) => (
                <option key={source} value={source}>{source}</option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </Select>
          </Field>
          <Field label="Estimated deal value (₹)">
            <Input type="number" min="0" value={form.dealValue} onChange={(e) => setForm({ ...form, dealValue: e.target.value })} placeholder="2500000" />
          </Field>
          <Field label="Follow-up date">
            <Input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label={editing ? 'Add a note' : 'Notes'}>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Discovery call notes, next steps..." />
            </Field>
          </div>
          {editing && editing.notes?.length > 0 && (
            <div className="sm:col-span-2">
              <p className="label">Existing notes</p>
              <div className="space-y-2">
                {editing.notes.map((note, i) => (
                  <div key={i} className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                    {note.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Delete lead"
        message={`Delete "${confirm?.title}"? Related tasks are removed too.`}
        loading={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={remove}
      />
    </div>
  );
}
