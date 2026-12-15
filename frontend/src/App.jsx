import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Companies from './pages/Companies';
import CompanyDetails from './pages/CompanyDetails';
import Contacts from './pages/Contacts';
import Leads from './pages/Leads';
import Campaigns from './pages/Campaigns';
import CampaignDetails from './pages/CampaignDetails';
import Tasks from './pages/Tasks';
import Notifications from './pages/Notifications';
import UserManagement from './pages/UserManagement';
import Profile from './pages/Profile';
import DemoLayout from './pages/demo/DemoLayout';
import DemoHome from './pages/demo/DemoHome';
import DemoProduct from './pages/demo/DemoProduct';
import DemoPricing from './pages/demo/DemoPricing';
import DemoAbout from './pages/demo/DemoAbout';
import DemoContact from './pages/demo/DemoContact';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/demo" element={<DemoLayout />}>
        <Route index element={<DemoHome />} />
        <Route path="product" element={<DemoProduct />} />
        <Route path="pricing" element={<DemoPricing />} />
        <Route path="about" element={<DemoAbout />} />
        <Route path="contact" element={<DemoContact />} />
      </Route>

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="companies" element={<Companies />} />
        <Route path="companies/:id" element={<CompanyDetails />} />
        <Route path="contacts" element={<Contacts />} />
        <Route path="leads" element={<Leads />} />
        <Route path="campaigns" element={<Campaigns />} />
        <Route path="campaigns/:id" element={<CampaignDetails />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="notifications" element={<Notifications />} />
        <Route
          path="users"
          element={
            <ProtectedRoute roles={['admin']}>
              <UserManagement />
            </ProtectedRoute>
          }
        />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
