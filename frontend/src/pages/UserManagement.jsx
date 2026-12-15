import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, Search, ShieldCheck, Trash2, UserCog } from 'lucide-react';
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
import { date } from '../utils/format';

const ROLES = [
  { value: 'admin', label: 'Administrator' },
  { value: 'sales_manager', label: 'Sales Manager' },
  { value: 'sales_rep', label: 'Sales Representative' },
  { value: 'marketing_manager', label: 'Marketing Manager' },
];

const empty = { firstName: '', lastName: '', email: '', password: '', role: 'sales_rep', title: '', phone: '', isActive: true };

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 400);
  const [roleFilter, setRoleFilter] = useState('');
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
      const { data } = await api.get('/users', { params: { page, limit: 10, search: debounced || undefined, role: roleFilter || undefined } });
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, debounced, roleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debounced, roleFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(empty);
    setModal(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      firstName: item.firstName,
      lastName: item.lastName,
      email: item.email,
      password: '',
      role: item.role,
      title: item.title || '',
      phone: item.phone || '',
      isActive: item.isActive,
    });
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await api.put(`/users/${editing._id}`, payload);
        toast.success('User updated');
      } else {
        await api.post('/users', form);
        toast.success('User created');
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
      await api.delete(`/users/${confirm._id}`);
      toast.success('User deleted');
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
        title="User Management"
        subtitle="Control roles, access and team membership."
        actions={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Add User</Button>}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email..." className="input pl-9" />
          </div>
          <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input sm:w-56">
            <option value="">All roles</option>
            {ROLES.map((role) => (
              <option key={role.value} value={role.value}>{role.label}</option>
            ))}
          </Select>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : items.length === 0 ? (
          <EmptyState icon={<UserCog className="h-5 w-5" />} title="No users found" message="Invite teammates to collaborate." action={<Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> Add user</Button>} />
        ) : (
          <div className="table-scroll">
            <table className="w-full">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="table-th">User</th>
                  <th className="table-th">Role</th>
                  <th className="table-th">Title</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Joined</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="table-td">
                      <div className="flex items-center gap-2.5">
                        <Avatar first={item.firstName} last={item.lastName} color={item.avatarColor} />
                        <div>
                          <p className="font-semibold text-navy-900">
                            {item.firstName} {item.lastName}
                            {item._id === currentUser?._id && <span className="ml-1.5 text-[10px] font-medium text-brand-600">(you)</span>}
                          </p>
                          <p className="text-[11px] text-slate-400">{item.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td">
                      <Badge tone={item.role === 'admin' ? 'danger' : item.role === 'sales_manager' ? 'brand' : item.role === 'marketing_manager' ? 'purple' : 'info'}>
                        {ROLES.find((r) => r.value === item.role)?.label || item.role}
                      </Badge>
                    </td>
                    <td className="table-td text-slate-500">{item.title || '—'}</td>
                    <td className="table-td">
                      <Badge tone={item.isActive ? 'success' : 'neutral'}>{item.isActive ? 'Active' : 'Disabled'}</Badge>
                    </td>
                    <td className="table-td text-slate-500">{date(item.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(item)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600" title="Edit">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setConfirm(item)}
                          disabled={item._id === currentUser?._id}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {meta && items.length > 0 && <Pagination meta={meta} onPage={setPage} />}
      </Card>

      <Card className="mt-4 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-navy-900">Role permissions</h3>
            <div className="mt-2 grid gap-2 text-xs text-slate-500 sm:grid-cols-2 lg:grid-cols-4">
              <p><span className="font-semibold text-slate-700">Admin:</span> full access, user management and system settings.</p>
              <p><span className="font-semibold text-slate-700">Sales Manager:</span> all accounts, assignment, team pipeline and analytics.</p>
              <p><span className="font-semibold text-slate-700">Sales Rep:</span> assigned companies, own leads and tasks.</p>
              <p><span className="font-semibold text-slate-700">Marketing:</span> campaigns, audiences and campaign analytics.</p>
            </div>
          </div>
        </div>
      </Card>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? 'Edit user' : 'Add user'}
        description={editing ? 'Update role and access.' : 'New users receive the selected role immediately.'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={save} loading={saving}>{editing ? 'Save changes' : 'Create user'}</Button>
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
          <Field label="Role" required>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((role) => (
                <option key={role.value} value={role.value}>{role.label}</option>
              ))}
            </Select>
          </Field>
          <Field label="Job title">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Account Executive" />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label={editing ? 'New password (optional)' : 'Password'} required={!editing} hint="At least 6 characters">
            <Input type="password" required={!editing} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editing ? 'Leave blank to keep current' : '••••••••'} />
          </Field>
          <Field label="Account status">
            <Select value={form.isActive ? 'active' : 'disabled'} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'active' })}>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </Select>
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Delete user"
        message={`Delete ${confirm?.firstName} ${confirm?.lastName}? Leads assigned to this user must be reassigned first.`}
        loading={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={remove}
      />
    </div>
  );
}
