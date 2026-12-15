import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Globe,
  Mail,
  MapPin,
  Phone,
  Plus,
  Target,
  Users,
} from 'lucide-react';
import api, { apiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  IntentBar,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Tabs,
  statusTone,
} from '../components/common/ui';
import { currency, date, eventLabel, relativeTime } from '../utils/format';

const emptyContact = { firstName: '', lastName: '', email: '', phone: '', designation: '' };

export default function CompanyDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const canManage = ['admin', 'sales_manager'].includes(user?.role);
  const canAddContact = ['admin', 'sales_manager', 'sales_rep'].includes(user?.role);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reps, setReps] = useState([]);
  const [savingOwner, setSavingOwner] = useState(false);
  const [contactModal, setContactModal] = useState(false);
  const [contactForm, setContactForm] = useState(emptyContact);
  const [contactSaving, setContactSaving] = useState(false);
  const [deleteContact, setDeleteContact] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [tab, setTab] = useState('contacts');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/companies/${id}`);
      setData(res.data);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!canManage) return;
    api.get('/users', { params: { all: true, role: 'sales_rep' } }).then((res) => setReps(res.data.items)).catch(() => {});
  }, [canManage]);

  const updateField = async (patch, successMessage) => {
    setSavingOwner(true);
    try {
      await api.put(`/companies/${id}`, patch);
      toast.success(successMessage);
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSavingOwner(false);
    }
  };

  const addContact = async (e) => {
    e.preventDefault();
    setContactSaving(true);
    try {
      await api.post('/contacts', { ...contactForm, company: id });
      toast.success('Contact added');
      setContactModal(false);
      setContactForm(emptyContact);
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setContactSaving(false);
    }
  };

  const removeContact = async () => {
    setDeleting(true);
    try {
      await api.delete(`/contacts/${deleteContact._id}`);
      toast.success('Contact deleted');
      setDeleteContact(null);
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Skeleton className="h-4 w-32" />
        <div className="mt-4 card p-6">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="mt-3 h-3 w-96" />
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2"><Skeleton className="h-64 w-full" /></div>
          <div className="card p-6"><Skeleton className="h-64 w-full" /></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <ErrorState message={error} onRetry={load} />
        <div className="pb-6 text-center">
          <Link to="/companies" className="text-xs font-semibold text-brand-600">← Back to companies</Link>
        </div>
      </Card>
    );
  }

  const company = data.item;
  const { contacts = [], leads = [], activities = [], tasks = [] } = data;
  const owner = company.assignedTo;

  return (
    <div>
      <Link to="/companies" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to companies
      </Link>

      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white">
            {company.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-navy-900 sm:text-2xl">{company.name}</h1>
              <Badge tone={statusTone(company.status)}>{company.status}</Badge>
              {company.archived && <Badge tone="danger">Archived</Badge>}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {company.industry}</span>
              <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {company.location || 'Location not set'}</span>
              {company.website && (
                <a href={company.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline">
                  <Globe className="h-3.5 w-3.5" /> Website
                </a>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canAddContact && (
            <Button size="sm" onClick={() => setContactModal(true)}>
              <Plus className="h-3.5 w-3.5" /> Add contact
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Website activity timeline" subtitle={`${activities.length} tracked event${activities.length === 1 ? '' : 's'} from the demo website`} />
            {activities.length === 0 ? (
              <EmptyState title="No activity recorded" message="Open the demo website and browse as this company to generate intent signals." />
            ) : (
              <div className="max-h-[420px] overflow-y-auto px-5 py-4">
                <ol className="relative border-l border-slate-200 pl-5">
                  {activities.map((activity) => (
                    <li key={activity._id} className="mb-5 last:mb-0">
                      <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-brand-500" />
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-navy-900">{eventLabel(activity.eventType)}</p>
                        <Badge tone="brand">+{activity.score || 0}</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {activity.page} · {relativeTime(activity.occurredAt)}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Session {activity.sessionId?.slice(0, 14)} · Visitor {activity.visitorId?.slice(0, 14)}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
              <Tabs
                value={tab}
                onChange={setTab}
                tabs={[
                  { value: 'contacts', label: `Contacts (${contacts.length})` },
                  { value: 'leads', label: `Leads (${leads.length})` },
                  { value: 'tasks', label: `Tasks (${tasks.length})` },
                ]}
              />
              {tab === 'contacts' && canAddContact && (
                <Button size="sm" variant="secondary" onClick={() => setContactModal(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              )}
              {tab === 'leads' && (
                <Link to="/leads" className="text-xs font-semibold text-brand-600">Manage leads →</Link>
              )}
            </div>

            {tab === 'contacts' &&
              (contacts.length === 0 ? (
                <EmptyState icon={<Users className="h-5 w-5" />} title="No contacts" message="Add the people who influence this purchase." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {contacts.map((contact) => (
                    <div key={contact._id} className="flex items-center gap-3 px-5 py-3">
                      <Avatar first={contact.firstName} last={contact.lastName} color="#4f46e5" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-navy-900">{contact.firstName} {contact.lastName}</p>
                        <p className="truncate text-xs text-slate-500">{contact.designation || 'No designation'}</p>
                      </div>
                      <div className="hidden text-right sm:block">
                        <p className="flex items-center gap-1 text-xs text-slate-600"><Mail className="h-3 w-3" /> {contact.email}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400"><Phone className="h-3 w-3" /> {contact.phone || '—'}</p>
                      </div>
                      {['admin', 'sales_manager'].includes(user?.role) && (
                        <button onClick={() => setDeleteContact(contact)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete contact">
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ))}

            {tab === 'leads' &&
              (leads.length === 0 ? (
                <EmptyState icon={<Target className="h-5 w-5" />} title="No leads" message="Create a lead to start tracking this opportunity." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {leads.map((lead) => (
                    <div key={lead._id} className="flex items-center gap-3 px-5 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-navy-900">{lead.title}</p>
                        <p className="truncate text-xs text-slate-500">
                          {lead.contact ? `${lead.contact.firstName} ${lead.contact.lastName}` : 'No contact'} · {currency(lead.dealValue)}
                        </p>
                      </div>
                      <Badge tone={statusTone(lead.status)}>{lead.status}</Badge>
                      <span className="hidden text-xs text-slate-500 sm:block">
                        {lead.assignedTo ? `${lead.assignedTo.firstName} ${lead.assignedTo.lastName}` : 'Unassigned'}
                      </span>
                    </div>
                  ))}
                </div>
              ))}

            {tab === 'tasks' &&
              (tasks.length === 0 ? (
                <EmptyState title="No tasks" message="Follow-up tasks for this account will appear here." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {tasks.map((task) => (
                    <div key={task._id} className="flex items-center gap-3 px-5 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-navy-900">{task.title}</p>
                        <p className="text-xs text-slate-500">Due {date(task.dueDate)}</p>
                      </div>
                      <Badge tone={statusTone(task.priority)}>{task.priority}</Badge>
                      <Badge tone={statusTone(task.displayStatus)}>{task.displayStatus}</Badge>
                    </div>
                  ))}
                </div>
              ))}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-navy-900">Buying intent</h3>
              <Badge tone={company.intentScore >= 70 ? 'success' : company.intentScore >= 40 ? 'warning' : 'neutral'}>
                {company.intentScore >= 70 ? 'High Intent' : company.intentScore >= 40 ? 'Medium Intent' : 'Low Intent'}
              </Badge>
            </div>
            <div className="mt-4">
              <IntentBar score={company.intentScore} breakdown={company.intentBreakdown} />
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
              Scores are calculated from tracked website events. One contribution per event type per session, capped at 100.
            </p>
          </Card>

          <Card>
            <CardHeader title="Company information" />
            <dl className="divide-y divide-slate-100 text-sm">
              {[
                ['Industry', company.industry],
                ['Location', company.location || '—'],
                ['Company size', company.size],
                ['Employees', Number(company.employeeCount || 0).toLocaleString('en-IN')],
                ['Annual revenue', currency(company.annualRevenue)],
                ['Campaigns', `${data.campaignCount || 0} target list(s)`],
                ['Created', date(company.createdAt)],
                ['Last updated', date(company.updatedAt)],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between px-5 py-2.5">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="text-xs font-medium text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-navy-900">Account ownership</h3>
            <div className="mt-3 flex items-center gap-3">
              {owner ? (
                <>
                  <Avatar first={owner.firstName} last={owner.lastName} color="#0f766e" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">{owner.firstName} {owner.lastName}</p>
                    <p className="truncate text-xs text-slate-500">{owner.email}</p>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500">No sales representative assigned.</p>
              )}
            </div>
            {canManage && (
              <div className="mt-4 space-y-3">
                <Field label="Assign representative">
                  <Select
                    value={owner?._id || owner || ''}
                    disabled={savingOwner}
                    onChange={(e) => updateField({ assignedTo: e.target.value || null }, 'Owner updated')}
                  >
                    <option value="">Unassigned</option>
                    {reps.map((rep) => (
                      <option key={rep._id} value={rep._id}>{rep.firstName} {rep.lastName}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Account status">
                  <Select
                    value={company.status}
                    disabled={savingOwner}
                    onChange={(e) => updateField({ status: e.target.value }, 'Status updated')}
                  >
                    <option value="Prospect">Prospect</option>
                    <option value="Customer">Customer</option>
                    <option value="Inactive">Inactive</option>
                  </Select>
                </Field>
              </div>
            )}
            {company.description && (
              <div className="mt-4 rounded-lg bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Notes</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{company.description}</p>
              </div>
            )}
            <div className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-400">
              <CalendarDays className="h-3 w-3" /> Intent updated {relativeTime(company.intentUpdatedAt)}
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={contactModal}
        onClose={() => setContactModal(false)}
        title="Add contact"
        description={`New contact at ${company.name}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setContactModal(false)}>Cancel</Button>
            <Button onClick={addContact} loading={contactSaving}>Add contact</Button>
          </>
        }
      >
        <form onSubmit={addContact} className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" required>
            <Input required value={contactForm.firstName} onChange={(e) => setContactForm({ ...contactForm, firstName: e.target.value })} />
          </Field>
          <Field label="Last name" required>
            <Input required value={contactForm.lastName} onChange={(e) => setContactForm({ ...contactForm, lastName: e.target.value })} />
          </Field>
          <Field label="Email" required>
            <Input type="email" required value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <Input value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} placeholder="+91 98765 43210" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Designation">
              <Input value={contactForm.designation} onChange={(e) => setContactForm({ ...contactForm, designation: e.target.value })} placeholder="Head of Operations" />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteContact)}
        title="Delete contact"
        message={`Delete ${deleteContact?.firstName} ${deleteContact?.lastName}? Leads linked to this contact will keep their history but lose the contact link.`}
        loading={deleting}
        onCancel={() => setDeleteContact(null)}
        onConfirm={removeContact}
      />
    </div>
  );
}
