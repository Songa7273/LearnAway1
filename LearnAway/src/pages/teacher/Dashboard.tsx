import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { teacherSidebarLinks } from '@/lib/navigation';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BookOpenIcon,
  UsersIcon,
  ChartBarIcon,
  PlusIcon,
  EyeIcon,
  PencilIcon,
  ClipboardDocumentListIcon,
  AcademicCapIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

interface Course {
  id: string;
  title: string;
  description: string;
  subject: {
    name: string;
    icon: string;
    color: string;
  };
  enrollment_count: number;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  lessons_count?: number;
  quizzes_count?: number;
}

interface TeacherStats {
  total_courses: number;
  total_students: number;
  published_courses: number;
  average_completion: number;
  total_lessons: number;
  active_enrollments: number;
}

interface RecentActivity {
  id: string;
  type: 'enrollment' | 'completion' | 'quiz';
  student_name: string;
  course_title: string;
  timestamp: string;
  details?: string;
}

const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [stats, setStats] = useState<TeacherStats>({
    total_courses: 0,
    total_students: 0,
    published_courses: 0,
    average_completion: 0,
    total_lessons: 0,
    active_enrollments: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Fetch teacher's courses
      const { data: coursesData, error: coursesError } = await supabase
        .from('courses')
        .select('id, title, description, status, created_at, subject_id')
        .eq('teacher_id', user.id)
        .order('created_at', { ascending: false });

      if (coursesError) throw coursesError;

      const courseIds = coursesData?.map(c => c.id) || [];

      // Get actual enrollment count per course
      const enrichedCourses = await Promise.all(
        (coursesData || []).map(async (course) => {
          // Get subject
          const { data: subjectData } = await supabase
            .from('subjects')
            .select('name, icon, color')
            .eq('id', course.subject_id)
            .maybeSingle();

          // Count active enrollments for this course
          const { count: enrollmentCount } = await supabase
            .from('enrollments')
            .select('id', { count: 'exact', head: true })
            .eq('course_id', course.id)
            .eq('is_active', true);

          // Count lessons
          const { count: lessonsCount } = await supabase
            .from('lessons')
            .select('id', { count: 'exact', head: true })
            .eq('course_id', course.id);

          // Count quizzes
          const { count: quizzesCount } = await supabase
            .from('quizzes')
            .select('id', { count: 'exact', head: true })
            .eq('course_id', course.id);

          return {
            ...course,
            subject: subjectData || { name: 'Unknown', icon: '📚', color: '#6B7280' },
            enrollment_count: enrollmentCount || 0,
            lessons_count: lessonsCount || 0,
            quizzes_count: quizzesCount || 0,
          };
        })
      );

      setCourses(enrichedCourses);

      // Calculate accurate stats
      const totalStudents = enrichedCourses.reduce((sum, course) => sum + course.enrollment_count, 0);
      const publishedCourses = enrichedCourses.filter(c => c.status === 'published').length;
      const totalLessons = enrichedCourses.reduce((sum, course) => sum + course.lessons_count, 0);

      // Calculate average completion rate
      let avgCompletion = 0;
      if (courseIds.length > 0) {
        const { data: enrollmentsData } = await supabase
          .from('enrollments')
          .select('progress_percentage')
          .in('course_id', courseIds)
          .eq('is_active', true);

        if (enrollmentsData && enrollmentsData.length > 0) {
          const totalProgress = enrollmentsData.reduce((sum, e) => sum + (e.progress_percentage || 0), 0);
          avgCompletion = Math.round(totalProgress / enrollmentsData.length);
        }
      }

      // Count total active enrollments
      const { count: activeEnrollments } = await supabase
        .from('enrollments')
        .select('id', { count: 'exact', head: true })
        .in('course_id', courseIds)
        .eq('is_active', true);

      setStats({
        total_courses: coursesData?.length || 0,
        total_students: totalStudents,
        published_courses: publishedCourses,
        average_completion: avgCompletion,
        total_lessons: totalLessons,
        active_enrollments: activeEnrollments || 0,
      });

      // Fetch recent activities
      await fetchRecentActivities(courseIds);
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentActivities = async (courseIds: string[]) => {
    if (courseIds.length === 0) return;

    try {
      // Get recent enrollments
      const { data: recentEnrollments } = await supabase
        .from('enrollments')
        .select('id, student_id, course_id, enrolled_at, completed_at, progress_percentage')
        .in('course_id', courseIds)
        .order('enrolled_at', { ascending: false })
        .limit(10);

      if (!recentEnrollments || recentEnrollments.length === 0) return;

      // Get student and course details
      const studentIds = [...new Set(recentEnrollments.map(e => e.student_id))];
      const { data: studentsData } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', studentIds);

      const { data: coursesDataForActivity } = await supabase
        .from('courses')
        .select('id, title')
        .in('id', courseIds);

      // Transform to activities
      const activities: RecentActivity[] = recentEnrollments.map(enrollment => {
        const student = studentsData?.find(s => s.id === enrollment.student_id);
        const course = coursesDataForActivity?.find(c => c.id === enrollment.course_id);

        if (enrollment.completed_at) {
          return {
            id: enrollment.id,
            type: 'completion' as const,
            student_name: student?.full_name || 'Unknown Student',
            course_title: course?.title || 'Unknown Course',
            timestamp: enrollment.completed_at,
            details: 'Completed the course',
          };
        } else {
          return {
            id: enrollment.id,
            type: 'enrollment' as const,
            student_name: student?.full_name || 'Unknown Student',
            course_title: course?.title || 'Unknown Course',
            timestamp: enrollment.enrolled_at,
            details: `Progress: ${enrollment.progress_percentage}%`,
          };
        }
      });

      setRecentActivities(activities.slice(0, 5));
    } catch (error) {
      console.error('Error fetching recent activities:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full text-xs font-medium">Published</span>;
      case 'draft':
        return <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">Draft</span>;
      case 'archived':
        return <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded-full text-xs font-medium">Archived</span>;
      default:
        return null;
    }
  };

  const DashboardContent = () => {
    if (loading) {
      return (
        <div className="animate-pulse space-y-4 md:space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 md:h-24 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded-lg"></div>
        </div>
      );
    }

    return (
      <div className="space-y-4 md:space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
          <Card className="border-emerald-100">
            <CardHeader className="pb-2 md:pb-3 p-3 md:p-6">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs sm:text-sm font-medium text-gray-600">Total Courses</CardTitle>
                <BookOpenIcon className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-600" />
              </div>
            </CardHeader>
            <CardContent className="p-3 md:p-6 pt-0">
              <div className="text-xl sm:text-2xl font-bold text-gray-900">{stats.total_courses}</div>
              <p className="text-xs text-gray-600 mt-1">All your courses</p>
            </CardContent>
          </Card>

          <Card className="border-blue-100">
            <CardHeader className="pb-2 md:pb-3 p-3 md:p-6">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs sm:text-sm font-medium text-gray-600">Students</CardTitle>
                <UsersIcon className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent className="p-3 md:p-6 pt-0">
              <div className="text-xl sm:text-2xl font-bold text-gray-900">{stats.active_enrollments}</div>
              <p className="text-xs text-gray-600 mt-1">Active enrollments</p>
            </CardContent>
          </Card>

          <Card className="border-green-100">
            <CardHeader className="pb-2 md:pb-3 p-3 md:p-6">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs sm:text-sm font-medium text-gray-600">Published</CardTitle>
                <ChartBarIcon className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
              </div>
            </CardHeader>
            <CardContent className="p-3 md:p-6 pt-0">
              <div className="text-xl sm:text-2xl font-bold text-gray-900">{stats.published_courses}</div>
              <p className="text-xs text-gray-600 mt-1">Live courses</p>
            </CardContent>
          </Card>

          <Card className="border-purple-100">
            <CardHeader className="pb-2 md:pb-3 p-3 md:p-6">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs sm:text-sm font-medium text-gray-600">Avg. Progress</CardTitle>
                <ChartBarIcon className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
              </div>
            </CardHeader>
            <CardContent className="p-3 md:p-6 pt-0">
              <div className="text-xl sm:text-2xl font-bold text-gray-900">{stats.average_completion}%</div>
              <p className="text-xs text-gray-600 mt-1">Student progress</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Courses */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 md:mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">Your Courses</h2>
              <p className="text-xs sm:text-sm text-gray-600">Manage and track your course content</p>
            </div>
            <Button 
              onClick={() => navigate('/teacher/courses')}
              size="sm"
              className="w-full sm:w-auto"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              <span className="text-xs sm:text-sm">View All Courses</span>
            </Button>
          </div>

          {courses.length === 0 ? (
            <Card className="text-center py-8 sm:py-12">
              <CardContent>
                <BookOpenIcon className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No courses yet</h3>
                <p className="text-sm sm:text-base text-gray-600 mb-4">Create your first course to start teaching</p>
                <Button onClick={() => navigate('/teacher/courses')}>
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Create Course
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {courses.slice(0, 6).map((course) => (
                <Card key={course.id} className="hover:shadow-lg transition-all duration-300 border-emerald-100">
                  <CardHeader className="pb-3 sm:pb-4 p-3 sm:p-6">
                    <div className="flex items-start justify-between mb-2">
                      <div 
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center text-lg sm:text-xl flex-shrink-0"
                        style={{ backgroundColor: course.subject?.color + '20' }}
                      >
                        {course.subject?.icon || '📚'}
                      </div>
                      {getStatusBadge(course.status)}
                    </div>
                    <CardTitle className="text-base sm:text-lg line-clamp-2">{course.title}</CardTitle>
                    <CardDescription className="line-clamp-2 text-xs sm:text-sm">
                      {course.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4 p-3 sm:p-6 pt-0">
                    <div className="flex items-center justify-between text-xs sm:text-sm text-gray-600">
                      <span className="truncate mr-2">{course.subject?.name}</span>
                      <span className="whitespace-nowrap">{course.enrollment_count} students</span>
                    </div>
                    
                    <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-gray-500">
                      <span>{course.lessons_count || 0} lessons</span>
                      <span>{course.quizzes_count || 0} quizzes</span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full text-xs sm:text-sm"
                        onClick={() => navigate(`/teacher/courses/${course.id}`)}
                      >
                        <EyeIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                        View
                      </Button>
                      <Button 
                        size="sm" 
                        className="w-full text-xs sm:text-sm"
                        onClick={() => navigate(`/teacher/courses/${course.id}`)}
                      >
                        <PencilIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                        Manage
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          
          {courses.length > 6 && (
            <div className="text-center mt-4 md:mt-6">
              <Button 
                variant="outline"
                onClick={() => navigate('/teacher/courses')}
              >
                View All {courses.length} Courses
              </Button>
            </div>
          )}
        </div>

        {/* Quick Actions & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
          <Card className="border-emerald-100">
            <CardHeader className="p-4 sm:p-6">
              <CardTitle className="text-base sm:text-lg">Quick Actions</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Common tasks and shortcuts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 sm:space-y-3 p-4 sm:p-6 pt-0">
              <Button 
                variant="outline" 
                className="w-full justify-start text-xs sm:text-sm" 
                onClick={() => navigate('/teacher/courses')}
              >
                <PlusIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                Create New Course
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start text-xs sm:text-sm"
                onClick={() => navigate('/teacher/students')}
              >
                <UsersIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                View All Students
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start text-xs sm:text-sm"
                onClick={() => navigate('/teacher/quizzes')}
              >
                <ClipboardDocumentListIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                Manage Quizzes
              </Button>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardHeader className="p-4 sm:p-6">
              <CardTitle className="text-base sm:text-lg">Recent Activity</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Latest updates from your courses</CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 pt-0">
              {recentActivities.length === 0 ? (
                <div className="text-center text-gray-500 py-6 sm:py-8">
                  <ChartBarIcon className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-xs sm:text-sm">No recent activity</p>
                  <p className="text-xs text-gray-400 mt-1">Activity will appear as students engage with your courses</p>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
                  {recentActivities.map((activity) => (
                    <div key={activity.id} className="flex items-start space-x-3 pb-3 border-b last:border-0">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        activity.type === 'completion' ? 'bg-green-100' : 'bg-blue-100'
                      }`}>
                        {activity.type === 'completion' ? (
                          <CheckCircleIcon className="h-4 w-4 text-green-600" />
                        ) : (
                          <AcademicCapIcon className="h-4 w-4 text-blue-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                          {activity.student_name}
                        </p>
                        <p className="text-xs text-gray-600 line-clamp-1">
                          {activity.details} • {activity.course_title}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(activity.timestamp).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout sidebarLinks={teacherSidebarLinks} title="Teacher Dashboard">
      <DashboardContent />
    </DashboardLayout>
  );
};

export default TeacherDashboard;