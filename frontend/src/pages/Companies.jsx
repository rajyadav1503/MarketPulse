import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Building2, Download, Filter, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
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
  IntentBadge,
  Modal,
  PageHeader,
  Pagination,
  Select,
  TableSkeleton,
  Textarea,
  statusTone,
} from '../components/common/ui';
import { currency } from '../utils/format';

const emptyForm = {
  name: '',
  website: '',
  industry: 'Jewellery',
  location: '',
  employeeCount: '',
  annualRevenue: '',
  size: 'Medium',
  status: 'Prospect',
  assignedTo: '',
  description: '',
};

export default function Companies() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const canManage = ['admin', 'sales_manager'].includes(user?.role);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [users, setUsers] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [locations, setLocations] = useState([]);
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(search, 400);
  const [filters, setFilters] = useState({
    industry: '',
    location: '',
    size: '',
    status: '',
    intentClass: searchParams.get('intentClass') || '',
    sortBy: 'intentScore',
    order: 'desc',
  });
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/companies', {
        params: { page, limit: 10, search: debouncedSearch || undefined, ...filters, sortBy: filters.sortBy, order: filters.order },
      });
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filters]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filters]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch) next.set('search', debouncedSearch);
    else next.delete('search');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    api.get('/companies/meta/filters').then((res) => {
      setIndustries(res.data.industries);
      setLocations(res.data.locations);
    });
    if (canManage) {
      api.get('/users', { params: { all: true, role: 'sales_rep' } }).then((res) => setUsers(res.data.items));
    }
  }, [canManage]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (company) => {
    setEditing(company);
    setForm({
      name: company.name || '',
      website: company.website || '',
      industry: company.industry || '',
      location: company.location || '',
      employeeCount: company.employeeCount || '',
      annualRevenue: company.annualRevenue || '',
      size: company.size || 'Medium',
      status: company.status || 'Prospect',
      assignedTo: company.assignedTo?._id || company.assignedTo || '',
      description: company.description || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Company name is required';
    if (!form.industry.trim()) errors.industry = 'Industry is required';
    if (form.website && !/^https?:\/\/.+\..+/.test(form.website)) errors.website = 'Enter a valid URL starting with http:// or https://';
    if (form.employeeCount && Number(form.employeeCount) < 0) errors.employeeCount = 'Cannot be negative';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const save = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        employeeCount: Number(form.employeeCount) || 0,
        annualRevenue: Number(form.annualRevenue) || 0,
        assignedTo: form.assignedTo || null,
      };
      if (editing) {
        await api.put(`/companies/${editing._id}`, payload);
        toast.success('Company updated');
      } else {
        await api.post('/companies', payload);
        toast.success('Company created');
      }
      setModalOpen(false);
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
      await api.delete(`/companies/${confirm._id}`);
      toast.success('Company archived');
      setConfirm(null);
      load();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setDeleting(false);
    }
  };

  const activeFilterCount = useMemo(
    () => Object.entries(filters).filter(([key, value]) => !['sortBy', 'order'].includes(key) && value).length,
    [filters]
  );

  const setFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  return (
    <div>
      <PageHeader
        title="Companies"
        subtitle="Target accounts, intent signals and ownership in one place."
        actions={
          canManage && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Company
            </Button>
          )
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by company name..."
              className="input pl-9"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={filters.sortBy}
              onChange={(e) => setFilter('sortBy', e.target.value)}
              className="input w-auto text-xs"
              aria-label="Sort by"
            >
              <option value="intentScore">Sort: Intent score</option>
              <option value="annualRevenue">Sort: Revenue</option>
              <option value="employeeCount">Sort: Employees</option>
              <option value="name">Sort: Name</option>
              <option value="createdAt">Sort: Newest</option>
            </Select>
            <Select value={filters.order} onChange={(e) => setFilter('order', e.target.value)} className="input w-auto text-xs" aria-label="Sort order">
              <option value="desc">High → Low</option>
              <option value="asc">Low → High</option>
            </Select>
            <Button variant="secondary" onClick={() => setShowFilters((v) => !v)}>
              <Filter className="h-4 w-4" /> Filters {activeFilterCount > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-[10px] text-white">{activeFilterCount}</span>}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Industry">
              <Select value={filters.industry} onChange={(e) => setFilter('industry', e.target.value)}>
                <option value="">All industries</option>
                {industries.map((industry) => (
                  <option key={industry} value={industry}>{industry}</option>
                ))}
              </Select>
            </Field>
            <Field label="Location">
              <Select value={filters.location} onChange={(e) => setFilter('location', e.target.value)}>
                <option value="">All locations</option>
                {locations.map((location) => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </Select>
            </Field>
            <Field label="Company size">
              <Select value={filters.size} onChange={(e) => setFilter('size', e.target.value)}>
                <option value="">Any size</option>
                <option value="Small">Small</option>
                <option value="Medium">Medium</option>
                <option value="Large">Large</option>
              </Select>
            </Field>
            <Field label="Account status">
              <Select value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
                <option value="">Any status</option>
                <option value="Prospect">Prospect</option>
                <option value="Customer">Customer</option>
                <option value="Inactive">Inactive</option>
              </Select>
            </Field>
            <Field label="Intent">
              <Select value={filters.intentClass} onChange={(e) => setFilter('intentClass', e.target.value)}>
                <option value="">Any intent</option>
                <option value="High">High (70+)</option>
                <option value="Medium">Medium (40-69)</option>
                <option value="Low">Low (&lt;40)</option>
              </Select>
            </Field>
            {activeFilterCount > 0 && (
              <div className="sm:col-span-2 lg:col-span-5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFilters({ industry: '', location: '', size: '', status: '', intentClass: '', sortBy: 'intentScore', order: 'desc' });
                    setSearch('');
                  }}
                >
                  <X className="h-3.5 w-3.5" /> Clear filters
                </Button>
              </div>
            )}
          </div>
        )}

        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : loading ? (
          <TableSkeleton rows={7} cols={7} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-5 w-5" />}
            title="No companies found"
            message="Try a different search or add your first target account."
            action={canManage ? <Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> Add company</Button> : null}
          />
        ) : (
          <>
            <div className="table-scroll hidden md:block">
              <table className="w-full">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="table-th">Company</th>
                    <th className="table-th">Industry</th>
                    <th className="table-th hidden 2xl:table-cell">Location</th>
                    <th className="table-th hidden xl:table-cell">Size</th>
                    <th className="table-th hidden xl:table-cell">Annual revenue</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Intent</th>
                    <th className="table-th">Owner</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((company) => (
                    <tr key={company._id} className="hover:bg-slate-50/70">
                      <td className="table-td">
                        <Link to={`/companies/${company._id}`} className="font-semibold text-navy-900 hover:text-brand-600">
                          {company.name}
                        </Link>
                        <p className="text-[11px] text-slate-400">{company.website || 'No website'}</p>
                      </td>
                      <td className="table-td">{company.industry}</td>
                      <td className="table-td hidden text-slate-500 min-[1440px]:table-cell">{company.location || '—'}</td>
                      <td className="table-td hidden xl:table-cell">
                        <Badge tone="neutral">{company.size}</Badge>
                      </td>
                      <td className="table-td hidden font-medium xl:table-cell">{currency(company.annualRevenue)}</td>
                      <td className="table-td">
                        <Badge tone={statusTone(company.status)}>{company.status}</Badge>
                      </td>
                      <td className="table-td">
                        <IntentBadge score={company.intentScore} />
                      </td>
                      <td className="table-td text-slate-500">
                        {company.assignedTo ? `${company.assignedTo.firstName} ${company.assignedTo.lastName}` : 'Unassigned'}
                      </td>
                      <td className="table-td">
                        <div className="flex items-center justify-end gap-1">
                          {canManage && (
                            <button onClick={() => openEdit(company)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600" title="Edit">
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                          {canManage && (
                            <button onClick={() => setConfirm(company)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Archive">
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

            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {items.map((company) => (
                <Link key={company._id} to={`/companies/${company._id}`} className="block px-4 py-3 hover:bg-slate-50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy-900">{company.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{company.industry} · {company.location}</p>
                      <p className="mt-1 text-xs text-slate-400">{currency(company.annualRevenue)} · {company.size}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <Badge tone={statusTone(company.status)}>{company.status}</Badge>
                      <IntentBadge score={company.intentScore} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
        {meta && items.length > 0 && <Pagination meta={meta} onPage={setPage} />}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit company' : 'Add company'}
        description="Company data powers intent scoring, campaigns and analytics."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={save} loading={saving}>{editing ? 'Save changes' : 'Create company'}</Button>
          </>
        }
      >
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <Field label="Company name" required error={formErrors.name}>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Shree Ratnam Jewellers" />
          </Field>
          <Field label="Website" error={formErrors.website}>
            <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://company.com" />
          </Field>
          <Field label="Industry" required>
            <Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="Jewellery" />
          </Field>
          <Field label="Location">
            <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Mumbai, India" />
          </Field>
          <Field label="Employee count">
            <Input type="number" min="0" value={form.employeeCount} onChange={(e) => setForm({ ...form, employeeCount: e.target.value })} placeholder="120" />
          </Field>
          <Field label="Annual revenue (₹)">
            <Input type="number" min="0" value={form.annualRevenue} onChange={(e) => setForm({ ...form, annualRevenue: e.target.value })} placeholder="85000000" />
          </Field>
          <Field label="Company size">
            <Select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })}>
              <option value="Small">Small</option>
              <option value="Medium">Medium</option>
              <option value="Large">Large</option>
            </Select>
          </Field>
          <Field label="Account status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="Prospect">Prospect</option>
              <option value="Customer">Customer</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </Field>
          <Field label="Assigned sales representative">
            <Select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
              <option value="">Unassigned</option>
              {users.map((rep) => (
                <option key={rep._id} value={rep._id}>{rep.firstName} {rep.lastName}</option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What does this company sell and why are they a fit?" />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Archive company"
        message={`Archive ${confirm?.name}? Related contacts, leads and activities stay in the database but the company is hidden from active lists.`}
        confirmLabel="Archive company"
        loading={deleting}
        onCancel={() => setConfirm(null)}
        onConfirm={remove}
      />
    </div>
  );
}
