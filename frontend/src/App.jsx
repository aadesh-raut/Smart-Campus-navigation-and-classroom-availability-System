import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './components/Login';
import ProtectedRoute from './components/ProtectedRoute';
import { StudentDashboard, FacultyDashboard, ManagerDashboard } from './pages/Dashboards';
import { NavigationPage } from './pages/Navigation';
import { FacultySearch } from './pages/FacultySearch';
import { ClassroomsPage } from './pages/Classrooms';
import { AuditoriumManager } from './pages/AuditoriumManager';
import { AuditoriumSchedule } from './pages/AuditoriumSchedule';
import { MapEditor } from './pages/MapEditor';
import { UserRoles } from './pages/UserRoles';
import { EventsPage } from './pages/EventsPage';
import { AcademicStructure } from './pages/AcademicStructure';
import { NotificationsPage } from './pages/NotificationsPage';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            {/* Student Routes */}
            <Route path="/student" element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout><StudentDashboard /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/student/navigation" element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout><NavigationPage /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/student/faculty-search" element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout><FacultySearch /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/student/classrooms" element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout><ClassroomsPage /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/student/auditorium" element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout><AuditoriumSchedule /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/student/events" element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout><EventsPage mode="student" /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/student/notifications" element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <Layout><NotificationsPage /></Layout>
              </ProtectedRoute>
            } />
            
            {/* Faculty Routes */}
            <Route path="/faculty" element={
              <ProtectedRoute allowedRoles={['FACULTY']}>
                <Layout><FacultyDashboard /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/faculty/faculty-search" element={
              <ProtectedRoute allowedRoles={['FACULTY']}>
                <Layout><FacultySearch /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/faculty/navigation" element={
              <ProtectedRoute allowedRoles={['FACULTY']}>
                <Layout><NavigationPage /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/faculty/auditorium" element={
              <ProtectedRoute allowedRoles={['FACULTY']}>
                <Layout><AuditoriumSchedule /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/faculty/events" element={
              <ProtectedRoute allowedRoles={['FACULTY']}>
                <Layout><EventsPage mode="faculty" /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/faculty/notifications" element={
              <ProtectedRoute allowedRoles={['FACULTY']}>
                <Layout><NotificationsPage /></Layout>
              </ProtectedRoute>
            } />
            
            {/* Manager Routes */}
            <Route path="/manager" element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <Layout><ManagerDashboard /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/manager/academic-structure" element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <Layout><AcademicStructure /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/manager/auditorium" element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <Layout><AuditoriumManager /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/manager/map-editor" element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <Layout><MapEditor /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/manager/users" element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <Layout><UserRoles /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/manager/events" element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <Layout><EventsPage mode="manager" /></Layout>
              </ProtectedRoute>
            } />
            <Route path="/manager/notifications" element={
              <ProtectedRoute allowedRoles={['MANAGER']}>
                <Layout><NotificationsPage /></Layout>
              </ProtectedRoute>
            } />

            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
