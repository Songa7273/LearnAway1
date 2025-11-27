import {
  BookOpenIcon,
  UsersIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline';

// Shared navigation links for Teacher portal
export const teacherSidebarLinks = [
  { name: 'Dashboard', href: '/teacher/dashboard', icon: ChartBarIcon },
  { name: 'My Courses', href: '/teacher/courses', icon: BookOpenIcon },
  { name: 'Students', href: '/teacher/students', icon: UsersIcon },
  { name: 'Quizzes', href: '/teacher/quizzes', icon: ClipboardDocumentListIcon },
];
