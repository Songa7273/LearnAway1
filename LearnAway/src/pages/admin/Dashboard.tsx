import React, { useState, useEffect } from 'react';
import {
  UserGroupIcon,
  AcademicCapIcon,
  BookOpenIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  PlusIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ClockIcon,
  CheckCircleIcon,
  TrophyIcon,
  FireIcon,
} from '@heroicons/react/24/outline';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { supabase } from '@/lib/supabase';
import { useNavigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

interface AdminStats {
  total_students: number;
  total_teachers: number;
  total_courses: number;
  total_subjects: number;
  total_enrollments: number;
  completed_enrollments: number;
  active_enrollments: number;
  total_lessons: number;
  total_quizzes: number;
  avg_completion_rate: number;
  student_growth: number;
  enrollment_growth: number;
}

interface EnrollmentTrend {
  date: string;
  enrollments: number;
  completions: number;
}

interface SubjectDistribution {
  name: string;
  courses: number;
  enrollments: number;
}

interface RecentActivity {
  id: string;
  type: 'enrollment' | 'completion' | 'new_user';
  user_name: string;
  course_title?: string;
  timestamp: string;
}

const adminSidebarLinks = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: ChartBarIcon },
  { name: 'Teachers', href: '/admin/teachers', icon: AcademicCapIcon },
  { name: 'Students', href: '/admin/students', icon: UserGroupIcon },
  { name: 'Subjects', href: '/admin/subjects', icon: BookOpenIcon },
  { name: 'Settings', href: '/admin/settings', icon: Cog6ToothIcon },
];

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats>({
    total_students: 0,
    total_teachers: 0,
    total_courses: 0,
    total_subjects: 0,
    total_enrollments: 0,
    completed_enrollments: 0,
    active_enrollments: 0,
    total_lessons: 0,
    total_quizzes: 0,
    avg_completion_rate: 0,
    student_growth: 0,
    enrollment_growth: 0,
  });
  const [enrollmentTrends, setEnrollmentTrends] = useState<EnrollmentTrend[]>([]);
  const [subjectDistribution, setSubjectDistribution] = useState<SubjectDistribution[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      await Promise.all([
        fetchStats(),
        fetchEnrollmentTrends(),
        fetchSubjectDistribution(),
        fetchRecentActivities(),
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Fetch total students
      const { count: studentCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'student');

      // Fetch total teachers
      const { count: teacherCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'teacher');

      // Fetch total courses
      const { count: courseCount } = await supabase
        .from('courses')
        .select('*', { count: 'exact', head: true });

      // Fetch total subjects
      const { count: subjectCount } = await supabase
        .from('subjects')
        .select('*', { count: 'exact', head: true });

      // Fetch enrollments data
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('*, courses(*)');

      const totalEnrollments = enrollments?.length || 0;
      const completedEnrollments = enrollments?.filter(e => e.status === 'completed').length || 0;
      const activeEnrollments = enrollments?.filter(e => e.status === 'in_progress').length || 0;

      // Fetch lessons count
      const { count: lessonsCount } = await supabase
        .from('lessons')
        .select('*', { count: 'exact', head: true });

      // Fetch quizzes count
      const { count: quizzesCount } = await supabase
        .from('quizzes')
        .select('*', { count: 'exact', head: true });

      // Calculate average completion rate
      const avgCompletionRate = totalEnrollments > 0 
        ? Math.round((completedEnrollments / totalEnrollments) * 100)
        : 0;

      // Calculate growth rates (last 30 days vs previous 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

      const { count: recentStudents } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'student')
        .gte('created_at', thirtyDaysAgo.toISOString());

      const { count: previousStudents } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'student')
        .gte('created_at', sixtyDaysAgo.toISOString())
        .lt('created_at', thirtyDaysAgo.toISOString());

      const studentGrowth = previousStudents && previousStudents > 0
        ? Math.round(((recentStudents || 0) - previousStudents) / previousStudents * 100)
        : (recentStudents || 0) > 0 ? 100 : 0;

      const { count: recentEnrollments } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true })
        .gte('enrolled_at', thirtyDaysAgo.toISOString());

      const { count: previousEnrollments } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true })
        .gte('enrolled_at', sixtyDaysAgo.toISOString())
        .lt('enrolled_at', thirtyDaysAgo.toISOString());

      const enrollmentGrowth = previousEnrollments && previousEnrollments > 0
        ? Math.round(((recentEnrollments || 0) - previousEnrollments) / previousEnrollments * 100)
        : (recentEnrollments || 0) > 0 ? 100 : 0;

      setStats({
        total_students: studentCount || 0,
        total_teachers: teacherCount || 0,
        total_courses: courseCount || 0,
        total_subjects: subjectCount || 0,
        total_enrollments: totalEnrollments,
        completed_enrollments: completedEnrollments,
        active_enrollments: activeEnrollments,
        total_lessons: lessonsCount || 0,
        total_quizzes: quizzesCount || 0,
        avg_completion_rate: avgCompletionRate,
        student_growth: studentGrowth,
        enrollment_growth: enrollmentGrowth,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchEnrollmentTrends = async () => {
    try {
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('enrolled_at, completed_at')
        .order('enrolled_at', { ascending: true });

      if (!enrollments) return;

      // Group by date (last 14 days)
      const trends: { [key: string]: { enrollments: number; completions: number } } = {};
      const last14Days = Array.from({ length: 14 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (13 - i));
        return date.toISOString().split('T')[0];
      });

      last14Days.forEach(date => {
        trends[date] = { enrollments: 0, completions: 0 };
      });

      enrollments.forEach(enrollment => {
        const enrollDate = enrollment.enrolled_at.split('T')[0];
        if (trends[enrollDate]) {
          trends[enrollDate].enrollments++;
        }
        if (enrollment.completed_at) {
          const completeDate = enrollment.completed_at.split('T')[0];
          if (trends[completeDate]) {
            trends[completeDate].completions++;
          }
        }
      });

      const trendData: EnrollmentTrend[] = last14Days.map(date => ({
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        enrollments: trends[date].enrollments,
        completions: trends[date].completions,
      }));

      setEnrollmentTrends(trendData);
    } catch (error) {
      console.error('Error fetching enrollment trends:', error);
    }
  };

  const fetchSubjectDistribution = async () => {
    try {
      const { data: subjects } = await supabase
        .from('subjects')
        .select('*, courses(*, enrollments(*))');

      if (!subjects) return;

      const distribution: SubjectDistribution[] = subjects.map(subject => ({
        name: subject.name,
        courses: subject.courses?.length || 0,
        enrollments: subject.courses?.reduce((sum: number, course: any) => 
          sum + (course.enrollments?.length || 0), 0) || 0,
      })).filter(s => s.courses > 0);

      setSubjectDistribution(distribution);
    } catch (error) {
      console.error('Error fetching subject distribution:', error);
    }
  };

  const fetchRecentActivities = async () => {
    try {
      // Fetch recent enrollments
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('*, profiles(full_name), courses(title)')
        .order('enrolled_at', { ascending: false })
        .limit(5);

      // Fetch recent completions
      const { data: completions } = await supabase
        .from('enrollments')
        .select('*, profiles(full_name), courses(title)')
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(5);

      // Fetch recent users
      const { data: newUsers } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .order('created_at', { ascending: false })
        .limit(5);

      const activities: RecentActivity[] = [];

      enrollments?.forEach(e => {
        activities.push({
          id: e.id,
          type: 'enrollment',
          user_name: e.profiles?.full_name || 'Unknown',
          course_title: e.courses?.title,
          timestamp: e.enrolled_at,
        });
      });

      completions?.forEach(e => {
        activities.push({
          id: e.id + '_completion',
          type: 'completion',
          user_name: e.profiles?.full_name || 'Unknown',
          course_title: e.courses?.title,
          timestamp: e.completed_at!,
        });
      });

      newUsers?.forEach(u => {
        activities.push({
          id: u.id,
          type: 'new_user',
          user_name: u.full_name || 'Unknown',
          timestamp: u.created_at,
        });
      });

      // Sort by timestamp and take top 10
      activities.sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      setRecentActivities(activities.slice(0, 10));
    } catch (error) {
      console.error('Error fetching recent activities:', error);
    }
  };

  const DashboardContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-64">
          <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-b-2 border-emerald-500"></div>
        </div>
      );
    }

    return (
      <div className="space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-sm sm:text-base text-gray-600">Monitor platform performance and analytics</p>
          </div>
          <div className="flex items-center space-x-2">
            <Button onClick={() => navigate('/admin/teachers')} size="sm">
              <PlusIcon className="w-4 h-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Add </span>Teacher
            </Button>
            <Button onClick={() => navigate('/admin/subjects')} variant="outline" size="sm">
              <PlusIcon className="w-4 h-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Add </span>Subject
            </Button>
          </div>
        </div>

        {/* Key Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium text-blue-900">Total Students</CardTitle>
              <UserGroupIcon className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-blue-900">{stats.total_students}</div>
              <div className="flex items-center text-xs text-blue-700 mt-1">
                {stats.student_growth >= 0 ? (
                  <ArrowTrendingUpIcon className="h-3 w-3 mr-1" />
                ) : (
                  <ArrowTrendingDownIcon className="h-3 w-3 mr-1" />
                )}
                <span>{Math.abs(stats.student_growth)}% from last month</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium text-emerald-900">Total Teachers</CardTitle>
              <AcademicCapIcon className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-emerald-900">{stats.total_teachers}</div>
              <p className="text-xs text-emerald-700 mt-1">Active educators</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium text-purple-900">Total Courses</CardTitle>
              <BookOpenIcon className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-purple-900">{stats.total_courses}</div>
              <p className="text-xs text-purple-700 mt-1">{stats.total_subjects} subjects</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium text-orange-900">Enrollments</CardTitle>
              <FireIcon className="h-4 w-4 sm:h-5 sm:w-5 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-orange-900">{stats.total_enrollments}</div>
              <div className="flex items-center text-xs text-orange-700 mt-1">
                {stats.enrollment_growth >= 0 ? (
                  <ArrowTrendingUpIcon className="h-3 w-3 mr-1" />
                ) : (
                  <ArrowTrendingDownIcon className="h-3 w-3 mr-1" />
                )}
                <span>{Math.abs(stats.enrollment_growth)}% from last month</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Secondary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <CheckCircleIcon className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-600">Completed</p>
                  <p className="text-base sm:text-lg font-bold text-gray-900">{stats.completed_enrollments}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <ClockIcon className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-600">Active</p>
                  <p className="text-base sm:text-lg font-bold text-gray-900">{stats.active_enrollments}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <BookOpenIcon className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-600">Lessons</p>
                  <p className="text-base sm:text-lg font-bold text-gray-900">{stats.total_lessons}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <TrophyIcon className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-600">Quizzes</p>
                  <p className="text-base sm:text-lg font-bold text-gray-900">{stats.total_quizzes}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Enrollment Trends Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Enrollment Trends (Last 14 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={enrollmentTrends}>
                  <defs>
                    <linearGradient id="colorEnrollments" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorCompletions" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="enrollments" 
                    stroke="#3b82f6" 
                    fillOpacity={1} 
                    fill="url(#colorEnrollments)" 
                    name="New Enrollments"
                  />
                  <Area 
                    type="monotone" 
                    dataKey="completions" 
                    stroke="#10b981" 
                    fillOpacity={1} 
                    fill="url(#colorCompletions)" 
                    name="Completions"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Subject Distribution Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Subject Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={subjectDistribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="courses" fill="#8b5cf6" name="Courses" />
                  <Bar dataKey="enrollments" fill="#10b981" name="Enrollments" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Completion Rate and Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Completion Rate */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Completion Rate</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-4 sm:py-8">
              <div className="relative w-32 h-32 sm:w-40 sm:h-40">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="50%"
                    cy="50%"
                    r="45%"
                    stroke="#e5e7eb"
                    strokeWidth="10"
                    fill="none"
                  />
                  <circle
                    cx="50%"
                    cy="50%"
                    r="45%"
                    stroke="#10b981"
                    strokeWidth="10"
                    fill="none"
                    strokeDasharray={`${stats.avg_completion_rate * 2.83} 283`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-2xl sm:text-3xl font-bold text-gray-900">{stats.avg_completion_rate}%</div>
                    <div className="text-xs text-gray-600">Average</div>
                  </div>
                </div>
              </div>
              <div className="mt-4 sm:mt-6 grid grid-cols-2 gap-4 w-full text-center">
                <div>
                  <div className="text-lg sm:text-xl font-bold text-green-600">{stats.completed_enrollments}</div>
                  <div className="text-xs text-gray-600">Completed</div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-bold text-blue-600">{stats.active_enrollments}</div>
                  <div className="text-xs text-gray-600">In Progress</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {recentActivities.map((activity) => (
                  <div key={activity.id} className="flex items-start space-x-3 p-2 sm:p-3 bg-gray-50 rounded-lg">
                    <div className={`p-2 rounded-full ${
                      activity.type === 'enrollment' ? 'bg-blue-100' :
                      activity.type === 'completion' ? 'bg-green-100' :
                      'bg-purple-100'
                    }`}>
                      {activity.type === 'enrollment' && <BookOpenIcon className="h-4 w-4 text-blue-600" />}
                      {activity.type === 'completion' && <CheckCircleIcon className="h-4 w-4 text-green-600" />}
                      {activity.type === 'new_user' && <UserGroupIcon className="h-4 w-4 text-purple-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                        {activity.type === 'enrollment' && `${activity.user_name} enrolled in ${activity.course_title}`}
                        {activity.type === 'completion' && `${activity.user_name} completed ${activity.course_title}`}
                        {activity.type === 'new_user' && `${activity.user_name} joined the platform`}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(activity.timestamp).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/admin/students')}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <UserGroupIcon className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Manage Students</h3>
                  <p className="text-xs text-gray-600">View all students</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/admin/teachers')}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-green-100 rounded-lg">
                  <AcademicCapIcon className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Manage Teachers</h3>
                  <p className="text-xs text-gray-600">Add or edit teachers</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/admin/subjects')}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <BookOpenIcon className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Manage Subjects</h3>
                  <p className="text-xs text-gray-600">Add or edit subjects</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/admin/settings')}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-gray-100 rounded-lg">
                  <Cog6ToothIcon className="h-6 w-6 text-gray-600" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Settings</h3>
                  <p className="text-xs text-gray-600">Platform settings</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout sidebarLinks={adminSidebarLinks} title="Admin Dashboard">
      <DashboardContent />
    </DashboardLayout>
  );
};

export default AdminDashboard;