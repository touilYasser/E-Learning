import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { SocketProvider } from './contexts/SocketContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'

// Pages
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Courses from './pages/Courses'
import CourseDetail from './pages/CourseDetail'
import CreateCourse from './pages/CreateCourse'
import Exams from './pages/Exams'
import ExamDetail from './pages/ExamDetail'
import ExamEdit from './pages/ExamEdit'
import ExamResults from './pages/ExamResults'
import Grades from './pages/Grades'
import Messages from './pages/Messages'
import Forum from './pages/Forum'
import Profile from './pages/Profile'
import Users from './pages/Users'
import Settings from './pages/Settings'
import Certificates from './pages/Certificates'
import LearningPaths from './pages/LearningPaths'
import LearningPathDetail from './pages/LearningPathDetail'
import Specializations from './pages/Specializations'
import CourseModules from './pages/CourseModules'
import CoursePayment from './pages/CoursePayment'
import StudentProgress from './pages/StudentProgress'
import NotFound from './pages/NotFound'

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          <Route element={<Layout />}>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses"
              element={
                <ProtectedRoute>
                  <Courses />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses/create"
              element={
                <ProtectedRoute allowedRoles={['teacher']}>
                  <CreateCourse />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses/:id"
              element={
                <ProtectedRoute>
                  <CourseDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <CreateCourse />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses/:id/learn"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <CourseModules />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses/:id/payment"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <CoursePayment />
                </ProtectedRoute>
              }
            />
            <Route
              path="/exams"
              element={
                <ProtectedRoute>
                  <Exams />
                </ProtectedRoute>
              }
            />
            <Route
              path="/exams/create"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <ExamEdit />
                </ProtectedRoute>
              }
            />
            <Route
              path="/exams/:id"
              element={
                <ProtectedRoute>
                  <ExamDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/exams/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <ExamEdit />
                </ProtectedRoute>
              }
            />
            <Route
              path="/exams/:id/results"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <ExamResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="/grades"
              element={
                <ProtectedRoute>
                  <Grades />
                </ProtectedRoute>
              }
            />
            <Route
              path="/messages"
              element={
                <ProtectedRoute>
                  <Messages />
                </ProtectedRoute>
              }
            />
            <Route
              path="/forum"
              element={
                <ProtectedRoute>
                  <Forum />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <Users />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users/:id/progress"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <StudentProgress />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <Settings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/certificates"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <Certificates />
                </ProtectedRoute>
              }
            />
            <Route
              path="/learning-paths"
              element={
                <ProtectedRoute>
                  <LearningPaths />
                </ProtectedRoute>
              }
            />
            <Route
              path="/learning-paths/:id"
              element={
                <ProtectedRoute>
                  <LearningPathDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/specializations"
              element={
                <ProtectedRoute>
                  <Specializations />
                </ProtectedRoute>
              }
            />
          </Route>
          
          <Route path="/404" element={<NotFound />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </SocketProvider>
    </AuthProvider>
  )
}

export default App

