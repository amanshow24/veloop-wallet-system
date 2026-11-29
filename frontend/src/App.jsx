import { Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './components/RequireAuth.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { WalletProvider } from './context/WalletContext.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PayoutPage from './pages/PayoutPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import WalletPage from './pages/WalletPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function isAdmin(user) {
  return ['ADMIN', 'INTERNAL'].includes(user?.role);
}

function ProtectedApplication() {
  return (
    <RequireAuth>
      <AuthenticatedApplication />
    </RequireAuth>
  );
}

function AuthenticatedApplication() {
  const { user } = useAuth();
  return isAdmin(user) ? (
    <AppLayout />
  ) : (
    <WalletProvider>
      <AppLayout />
    </WalletProvider>
  );
}

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={isAdmin(user) ? '/admin' : '/wallet'} replace />;
}

function UserOnly({ children }) {
  const { user } = useAuth();
  return isAdmin(user) ? <Navigate to="/admin" replace /> : children;
}

function AdminOnly({ children }) {
  const { user } = useAuth();
  return isAdmin(user) ? children : <Navigate to="/wallet" replace />;
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route element={<ProtectedApplication />}>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/wallet" element={<UserOnly><WalletPage /></UserOnly>} />
          <Route path="/payout" element={<UserOnly><PayoutPage /></UserOnly>} />
          <Route path="/admin" element={<AdminOnly><AdminPage /></AdminOnly>} />
        </Route>
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
