import {
  HomeIcon,
  AcademicCapIcon,
  BookOpenIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';

export const studentSidebarLinks = [
  {
    name: 'Dashboard',
    href: '/student/dashboard',
    icon: HomeIcon,
    current: true,
  },
  {
    name: 'Browse Courses',
    href: '/student/courses',
    icon: AcademicCapIcon,
    current: false,
  },
  {
    name: 'My Learning',
    href: '/student/my-learning',
    icon: BookOpenIcon,
    current: false,
  },
  {
    name: 'Accomplishments',
    href: '/student/accomplishments',
    icon: TrophyIcon,
    current: false,
  },
];
