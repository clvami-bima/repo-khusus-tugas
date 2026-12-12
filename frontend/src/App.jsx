import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import EmployeeForm from './pages/EmployeeForm';
import PayrollRun from './pages/PayrollRun';
import Reports from './pages/Reports';
import Leave from './pages/Leave';
import Attendance from './pages/Attendance';
import MasterData from './pages/MasterData';
import QrAttendance from './pages/QrAttendance';
import Scan from './pages/Scan';
import Tickets from './pages/Tickets';
import MySalary from './pages/MySalary';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

// Peran pengelola yang boleh membuka halaman manajemen.
const MANAGERS = ['admin', 'staff', 'hr'];

// Halaman utama: karyawan langsung diarahkan ke "Gaji Saya".
function Home() {
  const { user } = useAuth();
  if (user?.role === 'employee') return <Navigate to="/my-salary" replace />;
  return <Dashboard />;
}

function Managed({ children }) {
  return <ProtectedRoute roles={MANAGERS}>{children}</ProtectedRoute>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-salary"
        element={
          <ProtectedRoute roles={['employee']}>
            <MySalary />
          </ProtectedRoute>
        }
      />

      <Route path="/scan" element={<ProtectedRoute><Scan /></ProtectedRoute>} />
      <Route path="/tickets" element={<ProtectedRoute><Tickets /></ProtectedRoute>} />
      <Route path="/qr-attendance" element={<Managed><QrAttendance /></Managed>} />
      <Route path="/employees" element={<Managed><Employees /></Managed>} />
      <Route path="/employees/:id" element={<Managed><EmployeeForm /></Managed>} />
      <Route path="/payroll" element={<Managed><PayrollRun /></Managed>} />
      <Route path="/attendance" element={<Managed><Attendance /></Managed>} />
      <Route path="/leave" element={<Managed><Leave /></Managed>} />
      <Route path="/reports" element={<Managed><Reports /></Managed>} />
      <Route path="/master-data" element={<Managed><MasterData /></Managed>} />
    </Routes>
  );
}