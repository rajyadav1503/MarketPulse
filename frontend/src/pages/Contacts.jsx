import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Pencil, Phone, Plus, Search, Trash2, Users } from 'lucide-react';
import api, { apiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import useDebounce from '../hooks/useDebounce';
import {
  Avatar,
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
} from '../components/common/ui';

const empty = { firstName: '', lastName: '', email: '', phone: '', designation: '', company: '' };

export default function Contacts() {
  const { user } = useAuth();
  const admin = ['admin', 'sales_manager'].includes(user?.role);
  const canWrite = ['admin', 'sales_manager', 'sales_rep'].includes(user?.role);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 400);
  const [companyFilter, setCompanyFilter] = useState('');
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/contacts', {
        params: { page, limit: 10, search: debounced || undefined, company: companyFilter || undefined },
      });
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, debounced, companyFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debounced, companyFilter]);

  useEffect(() => {
    api.get('/companies', { params: { limit: 100, sortBy: 'name', order: 'asc' } })
      .then((res) => setCompanies(res.data.items))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(empty);
    setModal(true);
  };

  const openEdit = (contact) => {
    setEditing(contact);
    setForm({
      firstName: contact.firstName,
      lastName: contact.lastName,
      email: contact.email,
      phone: contact.phone || '',
      designation: contact.designation || '',
      company: contact.company?._id || contact.company || '',
    });
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.company) return toast.error('Select a company');
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/contacts/${editing._id}`, form);
        toast.success('Contact updated');
      } else {
        await api.post('/contacts', form);
        toast.success('Contact created');
      }
      setModal(false);
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/contacts/${confirm._id}`);
      toast.success('Contact deleted');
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
        title="Contacts"
        subtitle="People who influence the buying decision at each account."
        actions={canWrite && <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Contact</Button>}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or designation..." className="input pl-9" />
          </div>
          <Select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)} className="input sm:w-64">
            <option value="">All companies</option>
            {companies.map((company) => (
              <option key={company._id} value={company._id}>{company.name}</option>
            ))}
          </Select>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : loading ? (
          <TableSkeleton rows={7} cols={5} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No contacts found"
            message="Add contacts to reach the right decision makers."
            action={canWrite ? <Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> Add contact</Button> : null}
          />
        ) : (
          <>
            <div className="table-scroll hidden md:block">
              <table className="w-full">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="table-th">Contact</th>
                    <th className="table-th">Company</th>
                    <th className="table-th">Email</th>
                    <th className="table-th hidden xl:table-cell">Phone</th>
                    <th className="table-th hidden xl:table-cell">Designation</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((contact) => (
                    <tr key={contact._id} className="hover:bg-slate-50/70">
                      <td className="table-td">
                        <div className="flex items-center gap-2.5">
                          <Avatar first={contact.firstName} last={contact.lastName} />
                          <span className="font-semibold text-navy-900">{contact.firstName} {contact.lastName}</span>
                        </div>
                      </td>
                      <td className="table-td">
                        {contact.company?._id ? (
                          <Link to={`/companies/${contact.company._id}`} className="font-medium text-brand-600 hover:underline">
                            {contact.company.name}
                          </Link>
                        ) : '—'}
                      </td>
                      <td className="table-td">{contact.email}</td>
                      <td className="table-td hidden text-slate-500 xl:table-cell">{contact.phone || '—'}</td>
                      <td className="table-td hidden xl:table-cell">
                        <Badge tone="neutral">{contact.designation || '—'}</Badge>
                      </td>
                      <td className="table-td">
                        <div className="flex items-center justify-end gap-1">
                          {canWrite && (
                            <button onClick={() => openEdit(contact)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600" title="Edit">
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                          {admin && (
                            <button onClick={() => setConfirm(contact)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete">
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
              {items.map((contact) => (
                <div key={contact._id} className="flex items-start gap-3 p-4">
                  <Avatar first={contact.firstName} last={contact.lastName} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-navy-900">{contact.firstName} {contact.lastName}</p>
                    <p className="text-xs text-slate-500">{contact.designation || 'No designation'} · {contact.company?.name}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><Mail className="h-3 w-3" /> {contact.email}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400"><Phone className="h-3 w-3" /> {contact.phone || '—'}</p>
                  </div>
                  {canWrite && (
                    <button onClick={() => openEdit(contact)} className="rounded-lg p-1.5 text-slate-400 hover:text-brand-600"><Pencil className="h-4 w-4" /></button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
        {meta && items.length > 0 && <Pagination meta={meta} onPage={setPage} />}
      </Card>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? 'Edit contact' : 'Add contact'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={save} loading={saving}>{editing ? 'Save changes' : 'Create contact'}</Button>
          </>
        }
      >
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" required>
            <Input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </Field>
          <Field label="Last name" required>
            <Input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </Field>
          <Field label="Email" required>
            <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
          </Field>
          <Field label="Company" required>
            <Select required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })}>
              <option value="">Select company</option>
              {companies.map((company) => (
                <option key={company._id} value={company._id}>{company.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Designation">
            <Input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="Head of Operations" />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Delete contact"
        message={`Delete ${confirm?.firstName} ${confirm?.lastName}? This cannot be undone.`}
        loading={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={remove}
      />
    </div>
  );
}
