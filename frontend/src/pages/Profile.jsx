import { useState } from 'react';
import toast from 'react-hot-toast';
import { KeyRound, ShieldCheck, UserRound } from 'lucide-react';
import api, { apiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, PageHeader } from '../components/common/ui';
import { date } from '../utils/format';

const roleLabels = {
  admin: 'Administrator',
  sales_manager: 'Sales Manager',
  sales_rep: 'Sales Representative',
  marketing_manager: 'Marketing Manager',
};

const roleSummary = {
  admin: 'Full application access, user management and system settings.',
  sales_manager: 'All accounts, lead assignment, team pipeline and analytics.',
  sales_rep: 'Assigned companies, your leads, follow-up tasks and activity history.',
  marketing_manager: 'Campaign creation, target audiences and campaign analytics.',
};

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
    title: user?.title || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', profile);
      updateUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirm) return toast.error('New passwords do not match');
    if (passwords.newPassword.length < 6) return toast.error('Password must be at least 6 characters');
    setSavingPassword(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success('Password changed');
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <PageHeader title="My Profile" subtitle="Manage your personal details and password." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <Avatar first={user?.firstName} last={user?.lastName} color={user?.avatarColor} size="lg" />
            <h2 className="mt-3 text-base font-bold text-navy-900">{user?.firstName} {user?.lastName}</h2>
            <p className="text-xs text-slate-500">{user?.email}</p>
            <Badge tone="brand" className="mt-2">{roleLabels[user?.role]}</Badge>
            {user?.title && <p className="mt-2 text-xs text-slate-500">{user.title}</p>}
          </div>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Member since</span>
              <span className="font-medium text-slate-800">{date(user?.createdAt)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Account status</span>
              <Badge tone={user?.isActive ? 'success' : 'neutral'}>{user?.isActive ? 'Active' : 'Disabled'}</Badge>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-brand-50/60 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Your permissions
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{roleSummary[user?.role]}</p>
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Personal information" subtitle="Shown across the workspace" />
            <form onSubmit={saveProfile} className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="First name" required>
                <Input required value={profile.firstName} onChange={(e) => setProfile({ ...profile, firstName: e.target.value })} />
              </Field>
              <Field label="Last name" required>
                <Input required value={profile.lastName} onChange={(e) => setProfile({ ...profile, lastName: e.target.value })} />
              </Field>
              <Field label="Email" hint="Email changes are managed by an administrator">
                <Input value={user?.email || ''} disabled />
              </Field>
              <Field label="Phone">
                <Input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="+91 98765 43210" />
              </Field>
              <Field label="Job title">
                <Input value={profile.title} onChange={(e) => setProfile({ ...profile, title: e.target.value })} placeholder="Account Executive" />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" loading={savingProfile}>
                  <UserRound className="h-4 w-4" /> Save profile
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <CardHeader title="Change password" subtitle="Use at least 6 characters" />
            <form onSubmit={changePassword} className="grid gap-4 p-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Current password" required>
                  <Input type="password" required value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
                </Field>
              </div>
              <Field label="New password" required>
                <Input type="password" required value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
              </Field>
              <Field label="Confirm new password" required>
                <Input type="password" required value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" variant="dark" loading={savingPassword}>
                  <KeyRound className="h-4 w-4" /> Update password
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
