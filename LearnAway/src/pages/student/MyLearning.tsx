import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { studentSidebarLinks } from '@/lib/studentNavigation';
import toast from 'react-hot-toast';
import {
  BookOpenIcon,
  ClockIcon,
  AcademicCapIcon,
  ChartBarIcon,
  ArrowRightIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

interface Enrollment {
  id: string;
  progress_percentage: number;
  enrolled_at: string;
  completed_at: string | null;
  course: {
    id: string;
    title: string;
    description: string;
    thumbnail_url: string | null;
    teacher: {
      full_name: string;
    };
  };
  lessons_completed: number;
  total_lessons: number;
  has_quiz: boolean;
  quiz_passed: boolean;
}

const MyLearning: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'in-progress' | 'completed'>('all');

  useEffect(() => {
    if (user) {
      loadEnrollments();
    }
  }, [user]);

  const loadEnrollments = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Get all enrollments
      const { data: enrollmentsData, error: enrollError } = await supabase
        .from('enrollments')
        .select(`
          id,
          progress_percentage,
          enrolled_at,
          completed_at,
          course_id
        `)
        .eq('student_id', user.id)
        .eq('is_active', true)
        .order('enrolled_at', { ascending: false });

      if (enrollError) throw enrollError;

      if (!enrollmentsData || enrollmentsData.length === 0) {
        setEnrollments([]);
        setLoading(false);
        return;
      }

      // Get course details
      const courseIds = enrollmentsData.map((e) => e.course_id);
      const { data: coursesData, error: coursesError } = await supabase
        .from('courses')
        .select(`
          id,
          title,
          description,
          thumbnail_url,
          teacher_id
        `)
        .in('id', courseIds);

      if (coursesError) throw coursesError;

      // Get teacher details
      const teacherIds = coursesData?.map((c) => c.teacher_id).filter(Boolean) || [];
      const { data: teachersData } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', teacherIds);

      // Get lessons count and completed count for each course
      const enrichedEnrollments = await Promise.all(
        enrollmentsData.map(async (enrollment) => {
          const course = coursesData?.find((c) => c.id === enrollment.course_id);
          const teacher = teachersData?.find((t) => t.id === course?.teacher_id);

          // Get lessons for this course
          const { data: lessonsData, count: totalLessons } = await supabase
            .from('lessons')
            .select('id', { count: 'exact' })
            .eq('course_id', enrollment.course_id);

          // Count completed lessons - filter by lesson IDs, not course_id
          const lessonIds = lessonsData?.map(l => l.id) || [];
          const { count: lessonsCompleted } = await supabase
            .from('lesson_progress')
            .select('*', { count: 'exact', head: true })
            .eq('student_id', user.id)
            .in('lesson_id', lessonIds)
            .eq('is_completed', true);

          // Check if course has quiz and if student passed
          const { data: quizData, error: quizError } = await supabase
            .from('quizzes')
            .select('id')
            .eq('course_id', enrollment.course_id)
            .eq('status', 'published')
            .maybeSingle();

          let quizPassed = false;
          if (quizData && !quizError) {
            const { data: attemptData, error: attemptError } = await supabase
              .from('quiz_attempts')
              .select('is_passed')
              .eq('student_id', user.id)
              .eq('quiz_id', quizData.id)
              .eq('is_passed', true)
              .limit(1)
              .maybeSingle();

            quizPassed = !attemptError && !!attemptData;
          }

          return {
            ...enrollment,
            course: {
              id: course?.id || '',
              title: course?.title || 'Unknown Course',
              description: course?.description || '',
              thumbnail_url: course?.thumbnail_url || null,
              teacher: {
                full_name: teacher?.full_name || 'Unknown Teacher',
              },
            },
            lessons_completed: lessonsCompleted || 0,
            total_lessons: totalLessons || 0,
            has_quiz: !!quizData,
            quiz_passed: quizPassed,
          };
        })
      );

      setEnrollments(enrichedEnrollments);
    } catch (error: any) {
      console.error('Error loading enrollments:', error);
      toast.error('Failed to load your courses');
    } finally {
      setLoading(false);
    }
  };

  const filteredEnrollments = enrollments.filter((enrollment) => {
    if (filter === 'all') return true;
    if (filter === 'completed') return enrollment.completed_at !== null;
    if (filter === 'in-progress') return enrollment.completed_at === null;
    return true;
  });

  const stats = {
    total: enrollments.length,
    inProgress: enrollments.filter((e) => !e.completed_at).length,
    completed: enrollments.filter((e) => e.completed_at).length,
    avgProgress: enrollments.length > 0
      ? Math.round(enrollments.reduce((sum, e) => sum + e.progress_percentage, 0) / enrollments.length)
      : 0,
  };

  if (loading) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="My Learning">
        <div className="animate-pulse space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout sidebarLinks={studentSidebarLinks} title="My Learning">
      <div className="space-y-4 md:space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">My Learning</h1>
          <p className="text-sm sm:text-base text-gray-600">Track your enrolled courses and progress</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          <Card className="border-emerald-100">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-900">{stats.total}</div>
                  <div className="text-xs sm:text-sm text-gray-600">Total Courses</div>
                </div>
                <BookOpenIcon className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-100">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-900">{stats.inProgress}</div>
                  <div className="text-xs sm:text-sm text-gray-600">In Progress</div>
                </div>
                <ClockIcon className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-green-100">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-900">{stats.completed}</div>
                  <div className="text-xs sm:text-sm text-gray-600">Completed</div>
                </div>
                <CheckCircleIcon className="h-6 w-6 sm:h-8 sm:w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-purple-100">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-900">{stats.avgProgress}%</div>
                  <div className="text-xs sm:text-sm text-gray-600">Avg Progress</div>
                </div>
                <ChartBarIcon className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => setFilter('all')}
            size="sm"
            className="text-xs sm:text-sm"
          >
            All Courses ({stats.total})
          </Button>
          <Button
            variant={filter === 'in-progress' ? 'default' : 'outline'}
            onClick={() => setFilter('in-progress')}
            size="sm"
            className="text-xs sm:text-sm"
          >
            In Progress ({stats.inProgress})
          </Button>
          <Button
            variant={filter === 'completed' ? 'default' : 'outline'}
            onClick={() => setFilter('completed')}
            size="sm"
            className="text-xs sm:text-sm"
          >
            Completed ({stats.completed})
          </Button>
        </div>

        {/* Courses Grid */}
        {filteredEnrollments.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <BookOpenIcon className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">
                {filter === 'all' 
                  ? "You haven't enrolled in any courses yet" 
                  : `No ${filter === 'completed' ? 'completed' : 'in-progress'} courses`}
              </h3>
              <p className="text-sm sm:text-base text-gray-600 mb-4">
                {filter === 'all' 
                  ? "Browse available courses and start learning today!" 
                  : `Change the filter to see other courses`}
              </p>
              {filter === 'all' && (
                <Button onClick={() => navigate('/student/courses')}>
                  Browse Courses
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredEnrollments.map((enrollment) => (
              <Card
                key={enrollment.id}
                className="hover:shadow-lg transition-all duration-300 border-emerald-100 overflow-hidden"
              >
                {/* Course Image */}
                <div className="relative h-32 sm:h-40 bg-gradient-to-r from-emerald-400 to-blue-500">
                  {enrollment.course.thumbnail_url ? (
                    <img
                      src={enrollment.course.thumbnail_url}
                      alt={enrollment.course.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <AcademicCapIcon className="h-12 w-12 sm:h-16 sm:w-16 text-white opacity-50" />
                    </div>
                  )}
                  {enrollment.completed_at && (
                    <div className="absolute top-2 sm:top-3 right-2 sm:right-3 bg-green-500 text-white px-2 sm:px-3 py-1 rounded-full text-xs font-semibold">
                      ✓ Completed
                    </div>
                  )}
                </div>

                <CardHeader className="p-3 sm:p-6">
                  <CardTitle className="text-base sm:text-lg line-clamp-2">
                    {enrollment.course.title}
                  </CardTitle>
                  <p className="text-xs sm:text-sm text-gray-600">
                    by {enrollment.course.teacher.full_name}
                  </p>
                </CardHeader>

                <CardContent className="space-y-3 sm:space-y-4 p-3 sm:p-6 pt-0 sm:pt-0">
                  {/* Progress Bar */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs sm:text-sm font-medium text-gray-700">Progress</span>
                      <span className="text-xs sm:text-sm font-bold text-emerald-600">
                        {enrollment.progress_percentage}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2 sm:h-2.5">
                      <div
                        className="bg-emerald-600 h-2 sm:h-2.5 rounded-full transition-all duration-300"
                        style={{ width: `${enrollment.progress_percentage}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm text-gray-600">
                    <div className="flex items-center">
                      <BookOpenIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 flex-shrink-0" />
                      <span className="truncate">{enrollment.lessons_completed}/{enrollment.total_lessons} lessons</span>
                    </div>
                    <div className="flex items-center justify-end">
                      {enrollment.has_quiz ? (
                        enrollment.quiz_passed ? (
                          <span className="text-green-600 font-medium text-xs sm:text-sm">✓ Quiz Passed</span>
                        ) : (
                          <span className="text-orange-600 font-medium text-xs sm:text-sm">Quiz Available</span>
                        )
                      ) : (
                        <span className="text-gray-400 text-xs sm:text-sm">No Quiz</span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <Button
                      className="flex-1 text-xs sm:text-sm"
                      size="sm"
                      onClick={() => navigate(`/student/courses/${enrollment.course.id}`)}
                    >
                      {enrollment.completed_at ? 'Review' : 'Continue Learning'}
                      <ArrowRightIcon className="h-3 w-3 sm:h-4 sm:w-4 ml-2" />
                    </Button>
                    {enrollment.completed_at && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs sm:text-sm"
                        onClick={() => navigate(`/student/certificate/${enrollment.course.id}`)}
                      >
                        Certificate
                      </Button>
                    )}
                  </div>

                  {/* Enrolled Date */}
                  <div className="text-xs text-gray-500 pt-2 border-t">
                    Enrolled {new Date(enrollment.enrolled_at).toLocaleDateString()}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyLearning;
