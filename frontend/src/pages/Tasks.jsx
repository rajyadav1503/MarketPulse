import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarClock, CheckCircle2, Circle, Clock, Plus, Search, Trash2 } from 'lucide-react';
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
import { date } from '../utils/format';

const empty = { title: '', description: '', assignedTo: '', company: '', lead: '', dueDate: '', priority: 'Medium', status: 'Pending' };

export default function Tasks() {
  const { user } = useAuth();
  const canAssign = ['admin', 'sales_manager'].includes(user?.role);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 400);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [leads, setLeads] = useState([]);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/tasks', {
        params: { page, limit: 10, status: status || undefined, priority: priority || undefined, search: debounced || undefined },
      });
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, status, priority, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [status, priority, debounced]);

  useEffect(() => {
    api.get('/companies', { params: { limit: 100, sortBy: 'name', order: 'asc' } }).then((res) => setCompanies(res.data.items)).catch(() => {});
    api.get('/leads', { params: { limit: 100 } }).then((res) => setLeads(res.data.items)).catch(() => {});
    if (canAssign) api.get('/users', { params: { all: true } }).then((res) => setUsers(res.data.items)).catch(() => {});
  }, [canAssign]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...empty, assignedTo: canAssign ? '' : user._id });
    setModal(true);
  };

  const openEdit = (task) => {
    setEditing(task);
    setForm({
      title: task.title,
      description: task.description || '',
      assignedTo: task.assignedTo?._id || '',
      company: task.company?._id || '',
      lead: task.lead?._id || '',
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : '',
      priority: task.priority,
      status: task.status,
    });
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.dueDate) return toast.error('Due date is required');
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/tasks/${editing._id}`, form);
        toast.success('Task updated');
      } else {
        await api.post('/tasks', form);
        toast.success('Task created');
      }
      setModal(false);
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleComplete = async (task) => {
    setUpdating(task._id);
    try {
      await api.put(`/tasks/${task._id}`, { status: task.status === 'Completed' ? 'Pending' : 'Completed' });
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setUpdating(null);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/tasks/${confirm._id}`);
      toast.success('Task deleted');
      setConfirm(null);
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setDeleting(false);
    }
  };

  const summary = {
    pending: items.filter((t) => t.status === 'Pending').length,
    inProgress: items.filter((t) => t.status === 'In Progress').length,
    overdue: items.filter((t) => t.displayStatus === 'Overdue').length,
    completed: items.filter((t) => t.status === 'Completed').length,
  };

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle="Follow-ups, reminders and account actions for your team."
        actions={<Button onClick={openCreate}><Plus className="h-4 w-4" /> New Task</Button>}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Pending', summary.pending, 'bg-amber-50 text-amber-700'],
          ['In progress', summary.inProgress, 'bg-brand-50 text-brand-700'],
          ['Overdue', summary.overdue, 'bg-rose-50 text-rose-700'],
          ['Completed', summary.completed, 'bg-emerald-50 text-emerald-700'],
        ].map(([label, value, tone]) => (
          <Card key={label} className="p-3">
            <p className="text-[11px] font-medium text-slate-500">{label}</p>
            <div className="mt-1 flex items-center justify-between">
              <p className="text-xl font-bold text-navy-900">{value}</p>
              <span className={`h-2 w-2 rounded-full ${tone.split(' ')[0].replace('bg-', 'bg-')}`} />
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks..." className="input pl-9" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="input w-auto">
              <option value="">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Overdue">Overdue</option>
            </Select>
            <Select value={priority} onChange={(e) => setPriority(e.target.value)} className="input w-auto">
              <option value="">All priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </Select>
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : loading ? (
          <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={<CalendarClock className="h-5 w-5" />} title="No tasks found" message="Create a follow-up so nothing slips." action={<Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> New task</Button>} />
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((task) => {
              const overdue = task.displayStatus === 'Overdue';
              const done = task.status === 'Completed';
              return (
                <div key={task._id} className="flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50/60 sm:px-5">
                  <button
                    onClick={() => toggleComplete(task)}
                    disabled={updating === task._id}
                    className={`mt-0.5 rounded-full ${done ? 'text-emerald-500' : 'text-slate-300 hover:text-brand-500'}`}
                    title={done ? 'Mark as pending' : 'Mark complete'}
                  >
                    {done ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`text-sm font-semibold ${done ? 'text-slate-400 line-through' : 'text-navy-900'}`}>{task.title}</p>
                      <Badge tone={statusTone(task.priority)}>{task.priority}</Badge>
                      <Badge tone={statusTone(task.displayStatus)}>{task.displayStatus}</Badge>
                    </div>
                    {task.description && <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{task.description}</p>}
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span className={`inline-flex items-center gap-1 ${overdue ? 'font-semibold text-rose-500' : ''}`}>
                        <Clock className="h-3 w-3" /> Due {date(task.dueDate)}
                      </span>
                      <span>{task.company?.name || 'Internal task'}</span>
                      {task.lead && <span>Lead: {task.lead.title}</span>}
                      <span>Owner: {task.assignedTo ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}` : '—'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(task)} className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-brand-600">
                      Edit
                    </button>
                    {['admin', 'sales_manager'].includes(user?.role) && (
                      <button onClick={() => setConfirm(task)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {meta && items.length > 0 && <Pagination meta={meta} onPage={setPage} />}
      </Card>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editing ? 'Edit task' : 'New task'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={save} loading={saving}>{editing ? 'Save changes' : 'Create task'}</Button>
          </>
        }
      >
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Task title" required>
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Send proposal and pricing sheet" />
            </Field>
          </div>
          <Field label="Due date" required>
            <Input type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </Field>
          <Field label="Priority">
            <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </Select>
          </Field>
          {canAssign ? (
            <>
              <Field label="Assign to">
                <Select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
                  <option value="">Myself</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>{u.firstName} {u.lastName} ({u.role.replace('_', ' ')})</option>
                  ))}
                </Select>
              </Field>
              <Field label="Status">
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </Select>
              </Field>
            </>
          ) : (
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </Select>
            </Field>
          )}
          <Field label="Company">
            <Select value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })}>
              <option value="">None</option>
              {companies.map((company) => (
                <option key={company._id} value={company._id}>{company.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Related lead">
            <Select value={form.lead} onChange={(e) => setForm({ ...form, lead: e.target.value })}>
              <option value="">None</option>
              {leads.map((lead) => (
                <option key={lead._id} value={lead._id}>{lead.title}</option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Context and next steps..." />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Delete task"
        message={`Delete "${confirm?.title}"?`}
        loading={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={remove}
      />
    </div>
  );
}
