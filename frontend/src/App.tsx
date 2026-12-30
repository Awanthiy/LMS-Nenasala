import AdminWebsite from "./pages/admin/Website";
import OfficeSettings from "./pages/office/OfficeSettings";
import OfficeAddStudent from "./pages/office/OfficeAddStudent";
import OfficeClassDetail from "./pages/office/OfficeClassDetail";
import OfficeEditStudent from "./pages/office/EditStudent";
import AdminEditCourse from "./pages/admin/EditCourse";
import AdminAddCourse from "./pages/admin/AddCourse";
import AdminEditStudent from "./pages/admin/EditStudent";
import AdminEditTeacher from "./pages/admin/EditTeacher";
import AdminAddTeacher from "./pages/admin/AddTeacher";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import { roleHome } from "./api/auth.api";
import { ProtectedRoute } from "./routes/ProtectedRoute";

import Login from "./pages/Login";

import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminSettings from "./pages/admin/Settings";
import AdminNotifications from "./pages/admin/Notifications";
import AdminStudents from "./pages/admin/Students";
import AdminAddStudent from "./pages/admin/AddStudent";
import AdminStudentDetail from "./pages/admin/StudentDetail";
import AdminTeachers from "./pages/admin/Teachers";
import AdminTeacherDetail from "./pages/admin/TeacherDetail";
import AdminCourses from "./pages/admin/Courses";
import AdminCourseDetail from "./pages/admin/CourseDetail";
import AdminPayments from "./pages/admin/Payments";
import AdminPaymentLog from "./pages/admin/PaymentLog";
import AdminUsers from "./pages/admin/Users";
import AdminAddUser from "./pages/admin/AddUser";

import TeacherDashboard from "./pages/teacher/Dashboard";
import TeacherLayout from "./layouts/TeacherLayout";
import TeacherSubjects from "./pages/teacher/Subjects";
import TeacherSubjectDetail from "./pages/teacher/SubjectDetail";
import TeacherLessonEditor from "./pages/teacher/LessonEditor";
import TeacherAssignments from "./pages/teacher/Assignments";
import TeacherAssignmentDetail from "./pages/teacher/AssignmentDetail";
import TeacherMessages from "./pages/teacher/Messages";
import TeacherProfile from "./pages/teacher/Profile";
import TeacherStudents from "./pages/teacher/Students";

import StudentDashboard from "./pages/student/Dashboard";
import StudentLayout from "./layouts/StudentLayout";
import StudentClasses from "./pages/student/Classes";
import StudentClassDetail from "./pages/student/ClassDetail";
import StudentLesson from "./pages/student/Lesson";
import StudentProfile from "./pages/student/Profile";
import StudentMessages from "./pages/student/Messages";

import OfficeLayout from "./layouts/OfficeLayout";
import OfficeDashboard from "./pages/office/OfficeDashboard";
import OfficeStudents from "./pages/office/OfficeStudents";
import OfficeClasses from "./pages/office/OfficeClasses";
import OfficePayments from "./pages/office/OfficePayments";
import OfficeStudentDetails from "./pages/office/OfficeStudentDetails";

function HomeGate() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to={roleHome[user.role]} replace />;
  }

  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>

      <Route path="/" element={<HomeGate />} />

      <Route path="/login" element={<Login />} />


      {/* ==================== ADMIN ==================== */}

      <Route
        path="/admin"
        element={
          <ProtectedRoute role="ADMIN">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="students/new" element={<AdminAddStudent />} />
        <Route path="students/:id/edit" element={<AdminEditStudent />} />
        <Route path="students/:id" element={<AdminStudentDetail />} />
        <Route path="teachers" element={<AdminTeachers />} />
        <Route path="teachers/new" element={<AdminAddTeacher />} />
        <Route path="teachers/:id/edit" element={<AdminEditTeacher />} />
        <Route path="teachers/:id" element={<AdminTeacherDetail />} />
        <Route path="courses" element={<AdminCourses />} />
        <Route path="courses/new" element={<AdminAddCourse />} />
        <Route path="courses/:id/edit" element={<AdminEditCourse />} />
        <Route path="courses/:id" element={<AdminCourseDetail />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="payments/log" element={<AdminPaymentLog />} />
        <Route path="notifications" element={<AdminNotifications />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="users/new" element={<AdminAddUser />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="website" element={<AdminWebsite />} />
      </Route>


      {/* ==================== TEACHER ==================== */}

      <Route
        path="/teacher"
        element={
          <ProtectedRoute role="TEACHER">
            <TeacherLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<TeacherDashboard />} />
        <Route path="subjects" element={<TeacherSubjects />} />
        <Route
          path="subjects/:course"
          element={<TeacherSubjectDetail />}
        />
        <Route
          path="subjects/:course/lessons/new"
          element={<TeacherLessonEditor />}
        />
        <Route
          path="subjects/:course/lessons/:id"
          element={<TeacherLessonEditor />}
        />
        <Route path="assignments" element={<TeacherAssignments />} />
        <Route
          path="assignments/:id"
          element={<TeacherAssignmentDetail />}
        />
        <Route path="students" element={<TeacherStudents />} />
        <Route path="messages" element={<TeacherMessages />} />
        <Route path="profile" element={<TeacherProfile />} />
      </Route>


      {/* ==================== STUDENT ==================== */}

      <Route
        path="/student"
        element={
          <ProtectedRoute role="STUDENT">
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="classes" element={<StudentClasses />} />
        <Route
          path="classes/:course"
          element={<StudentClassDetail />}
        />
        <Route
          path="lessons/:id"
          element={<StudentLesson />}
        />
        <Route path="messages" element={<StudentMessages />} />
        <Route
          path="fees"
          element={<Navigate to="/student/profile" replace />}
        />
        <Route path="profile" element={<StudentProfile />} />
      </Route>


      {/* ==================== OFFICE STAFF ==================== */}

      <Route
        path="/office"
        element={
          <ProtectedRoute role="OFFICE">
            <OfficeLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<OfficeDashboard />} />      <Route path="students" element={<OfficeStudents />} />
      <Route path="students/new" element={<OfficeAddStudent />} />
      <Route path="students/:id" element={<OfficeStudentDetails />} />
        <Route path="students/:id/edit" element={<OfficeEditStudent />} />
          <Route path="classes" element={<OfficeClasses />} />
          <Route path="classes/:id" element={<OfficeClassDetail />} />
          <Route path="payments" element={<OfficePayments />} />
          <Route path="settings" element={<OfficeSettings />} />
      </Route>


      {/* ==================== FALLBACK ==================== */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}
















