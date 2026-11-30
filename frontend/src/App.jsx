import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import VoiceNavigator from './components/VoiceNavigator';
import { VoiceCommandProvider } from './context/VoiceCommandContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';

// ── Eagerly loaded (above-the-fold / always needed) ─────────────────────────
import WelcomePage from './pages/WelcomePage';
import LoginPage from './pages/LoginPage';
import OtpVerificationPage from './pages/OtpVerificationPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';

// ── Lazy-loaded routes (code-split per page) ─────────────────────────────────
const HostelDetailsPage      = lazy(() => import('./pages/HostelDetailsPage'));
const RoomDetailsPage        = lazy(() => import('./pages/RoomDetailsPage'));
const AboutPage              = lazy(() => import('./pages/AboutPage'));
const ContactPage            = lazy(() => import('./pages/ContactPage'));
const StudentDashboard       = lazy(() => import('./pages/StudentDashboard'));
const MyBookingsPage         = lazy(() => import('./pages/MyBookingsPage'));
const SavedHostelsPage       = lazy(() => import('./pages/SavedHostelsPage'));
const ProfilePage            = lazy(() => import('./pages/ProfilePage'));
const CheckoutPage           = lazy(() => import('./pages/CheckoutPage'));
const PaymentSuccessPage     = lazy(() => import('./pages/PaymentSuccessPage'));
const PaymentFailedPage      = lazy(() => import('./pages/PaymentFailedPage'));
const NotificationsPage      = lazy(() => import('./pages/NotificationsPage'));
const OwnerDashboard         = lazy(() => import('./pages/OwnerDashboard'));
const AddHostelPage          = lazy(() => import('./pages/AddHostelPage'));
const ManageHostelsPage      = lazy(() => import('./pages/ManageHostelsPage'));
const ManageRoomsPage        = lazy(() => import('./pages/ManageRoomsPage'));
const BookingRequestsPage    = lazy(() => import('./pages/BookingRequestsPage'));
const AdminDashboard         = lazy(() => import('./pages/AdminDashboard'));
const AdminUsersPage         = lazy(() => import('./pages/AdminUsersPage'));
const AdminHostelsPage       = lazy(() => import('./pages/AdminHostelsPage'));
const AdminBookingsPage      = lazy(() => import('./pages/AdminBookingsPage'));
const AdminPaymentsPage      = lazy(() => import('./pages/AdminPaymentsPage'));
const AdminNotificationsPage = lazy(() => import('./pages/AdminNotificationsPage'));

// ── Minimal fallback while lazy chunks load ───────────────────────────────────
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F5FF]">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#FF4B2B] border-t-transparent" />
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F7FC] p-6 text-center">
          <div className="bg-white rounded-3xl shadow-card border border-[#E6E6FA] max-w-md w-full p-6">
            <h2 className="text-lg font-extrabold text-[#20002E] mb-2">Something went wrong</h2>
            <p className="text-xs text-red-600 font-mono bg-red-50 p-3 rounded-xl mb-4 break-all">
              {this.state.error?.message || 'Unexpected UI error'}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = '/login';
              }}
              className="px-5 py-2.5 rounded-full bg-[#FF4B2B] text-white text-sm font-bold"
            >
              Back to Login
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <VoiceCommandProvider>
          <BrowserRouter>
            <ErrorBoundary>
            <VoiceNavigator />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public Routes */}
                <Route path="/"        element={<WelcomePage />} />
                <Route path="/home"    element={<HomePage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/hostels/:id"               element={<HostelDetailsPage />} />
                <Route path="/hostels/:id/rooms/:roomId" element={<RoomDetailsPage />} />
                <Route path="/login"   element={<LoginPage />} />
                <Route path="/verify-otp" element={<OtpVerificationPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/about"   element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />

                {/* Authenticated User Routes */}
                <Route path="/dashboard"      element={<ProtectedRoute><StudentDashboard /></ProtectedRoute>} />
                <Route path="/my-bookings"    element={<ProtectedRoute><MyBookingsPage /></ProtectedRoute>} />
                <Route path="/saved-hostels"  element={<ProtectedRoute><SavedHostelsPage /></ProtectedRoute>} />
                <Route path="/profile"        element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                <Route path="/checkout/:bookingId" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
                <Route path="/payment-success" element={<ProtectedRoute><PaymentSuccessPage /></ProtectedRoute>} />
                <Route path="/payment-failed"  element={<ProtectedRoute><PaymentFailedPage /></ProtectedRoute>} />
                <Route path="/notifications"   element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />

                {/* Hostel Owner Routes */}
                <Route path="/owner"                element={<ProtectedRoute allowedRoles={['owner', 'admin']}><OwnerDashboard /></ProtectedRoute>} />
                <Route path="/owner/add-hostel"     element={<ProtectedRoute allowedRoles={['owner', 'admin']}><AddHostelPage /></ProtectedRoute>} />
                <Route path="/owner/create-hostel"  element={<ProtectedRoute allowedRoles={['owner', 'admin']}><AddHostelPage /></ProtectedRoute>} />
                <Route path="/owner/manage-hostels" element={<ProtectedRoute allowedRoles={['owner', 'admin']}><ManageHostelsPage /></ProtectedRoute>} />
                <Route path="/owner/manage-rooms"   element={<ProtectedRoute allowedRoles={['owner', 'admin']}><ManageRoomsPage /></ProtectedRoute>} />
                <Route path="/owner/booking-requests" element={<ProtectedRoute allowedRoles={['owner', 'admin']}><BookingRequestsPage /></ProtectedRoute>} />

                {/* Admin Routes */}
                <Route path="/admin"                   element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/users"             element={<ProtectedRoute allowedRoles={['admin']}><AdminUsersPage /></ProtectedRoute>} />
                <Route path="/admin/hostels"           element={<ProtectedRoute allowedRoles={['admin']}><AdminHostelsPage /></ProtectedRoute>} />
                <Route path="/admin/bookings"          element={<ProtectedRoute allowedRoles={['admin']}><AdminBookingsPage /></ProtectedRoute>} />
                <Route path="/admin/payments"          element={<ProtectedRoute allowedRoles={['admin']}><AdminPaymentsPage /></ProtectedRoute>} />
                <Route path="/admin/notifications"     element={<ProtectedRoute allowedRoles={['admin']}><AdminNotificationsPage /></ProtectedRoute>} />
              </Routes>
            </Suspense>
            </ErrorBoundary>
          </BrowserRouter>
          </VoiceCommandProvider>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  );
}
