import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import AdminDashboard from './pages/admin/Dashboard'
import TeacherManagement from './pages/admin/TeacherManagement'
import SubjectManagement from './pages/admin/SubjectManagement'
import Students from './pages/admin/Students'
import TeacherDashboard from './pages/teacher/Dashboard'
import TeacherProfile from './pages/teacher/Profile'
import TeacherSettings from './pages/teacher/Settings'
import TeacherCourses from './pages/teacher/Courses'
import CourseDetail from './pages/teacher/CourseDetail'
import TeacherQuizzes from './pages/teacher/Quizzes'
import TeacherStudents from './pages/teacher/Students'
import StudentDashboard from './pages/student/Dashboard'
import BrowseCourses from './pages/student/BrowseCourses'
import StudentCourseView from './pages/student/CourseView'
import TakeQuiz from './pages/student/TakeQuiz'
import Certificate from './pages/student/Certificate'
import MyLearning from './pages/student/MyLearning'
import Accomplishments from './pages/student/Accomplishments'
import { AuthProvider } from './contexts/AuthContext'

function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50">
        <Toaster position="top-right" />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          
          {/* Admin Routes */}
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/teachers" element={<TeacherManagement />} />
          <Route path="/admin/students" element={<Students />} />
          <Route path="/admin/subjects" element={<SubjectManagement />} />
          
          {/* Teacher Routes */}
          <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
          <Route path="/teacher/courses" element={<TeacherCourses />} />
          <Route path="/teacher/courses/:courseId" element={<CourseDetail />} />
          <Route path="/teacher/quizzes" element={<TeacherQuizzes />} />
          <Route path="/teacher/students" element={<TeacherStudents />} />
          <Route path="/teacher/profile" element={<TeacherProfile />} />
          <Route path="/teacher/settings" element={<TeacherSettings />} />
          
          {/* Student Routes */}
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/courses" element={<BrowseCourses />} />
          <Route path="/student/courses/:courseId" element={<StudentCourseView />} />
          <Route path="/student/quiz/:quizId" element={<TakeQuiz />} />
          <Route path="/student/certificate/:courseId" element={<Certificate />} />
          <Route path="/student/my-learning" element={<MyLearning />} />
          <Route path="/student/accomplishments" element={<Accomplishments />} />
        </Routes>
      </div>
    </AuthProvider>
  )
}

export default App