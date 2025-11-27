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
  TrophyIcon,
  AcademicCapIcon,
  StarIcon,
  ArrowDownTrayIcon,
  ClockIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

interface CompletedCourse {
  id: string;
  course_id: string;
  completed_at: string;
  progress_percentage: number;
  course: {
    id: string;
    title: string;
    description: string;
    thumbnail_url: string | null;
    teacher: {
      full_name: string;
    };
  };
  quiz_score: number | null;
  total_lessons: number;
}

const Accomplishments: React.FC = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [completedCourses, setCompletedCourses] = useState<CompletedCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadAccomplishments();
    }
  }, [user]);

  const loadAccomplishments = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Get completed enrollments (don't filter by is_active - completed courses can be active or inactive)
      const { data: enrollmentsData, error: enrollError } = await supabase
        .from('enrollments')
        .select(`
          id,
          course_id,
          completed_at,
          progress_percentage
        `)
        .eq('student_id', user.id)
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false });

      if (enrollError) throw enrollError;

      if (!enrollmentsData || enrollmentsData.length === 0) {
        setCompletedCourses([]);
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

      // Enrich with course details and quiz scores
      const enrichedCourses = await Promise.all(
        enrollmentsData.map(async (enrollment) => {
          const course = coursesData?.find((c) => c.id === enrollment.course_id);
          const teacher = teachersData?.find((t) => t.id === course?.teacher_id);

          // Count total lessons
          const { count: totalLessons } = await supabase
            .from('lessons')
            .select('*', { count: 'exact', head: true })
            .eq('course_id', enrollment.course_id);

          // Get best quiz score
          const { data: quizData, error: quizError } = await supabase
            .from('quizzes')
            .select('id')
            .eq('course_id', enrollment.course_id)
            .eq('status', 'published')
            .maybeSingle();

          let quizScore = null;
          if (quizData && !quizError) {
            const { data: bestAttempt, error: attemptError } = await supabase
              .from('quiz_attempts')
              .select('percentage')
              .eq('student_id', user.id)
              .eq('quiz_id', quizData.id)
              .eq('is_passed', true)
              .order('percentage', { ascending: false })
              .limit(1)
              .maybeSingle();

            if (bestAttempt && !attemptError) {
              quizScore = Math.round(bestAttempt.percentage);
            }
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
            quiz_score: quizScore,
            total_lessons: totalLessons || 0,
          };
        })
      );

      setCompletedCourses(enrichedCourses);
    } catch (error: any) {
      console.error('Error loading accomplishments:', error);
      toast.error('Failed to load accomplishments');
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    totalCompleted: completedCourses.length,
    avgScore: completedCourses.filter(c => c.quiz_score !== null).length > 0
      ? Math.round(
          completedCourses
            .filter(c => c.quiz_score !== null)
            .reduce((sum, c) => sum + (c.quiz_score || 0), 0) /
          completedCourses.filter(c => c.quiz_score !== null).length
        )
      : 0,
    totalLessons: completedCourses.reduce((sum, c) => sum + c.total_lessons, 0),
  };

  console.log('🏆 Completed courses:', completedCourses.length);
  console.log('📊 Courses with quiz scores:', completedCourses.filter(c => c.quiz_score !== null).length);
  console.log('📝 Quiz scores:', completedCourses.map(c => c.quiz_score));
  console.log('🎯 Calculated average:', stats.avgScore);

  if (loading) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="Accomplishments">
        <div className="animate-pulse space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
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
    <DashboardLayout sidebarLinks={studentSidebarLinks} title="Accomplishments">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Accomplishments</h1>
            <p className="text-gray-600">Celebrate your completed courses and certificates</p>
          </div>
          <TrophyIcon className="h-12 w-12 text-yellow-500" />
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-yellow-100 bg-gradient-to-br from-yellow-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-gray-900">{stats.totalCompleted}</div>
                  <div className="text-sm text-gray-600">Courses Completed</div>
                </div>
                <TrophyIcon className="h-10 w-10 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-green-100 bg-gradient-to-br from-green-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-gray-900">{stats.avgScore}%</div>
                  <div className="text-sm text-gray-600">Average Quiz Score</div>
                </div>
                <StarIcon className="h-10 w-10 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-100 bg-gradient-to-br from-blue-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-gray-900">{stats.totalLessons}</div>
                  <div className="text-sm text-gray-600">Lessons Completed</div>
                </div>
                <CheckCircleIcon className="h-10 w-10 text-blue-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Congratulatory Message */}
        {completedCourses.length > 0 && (
          <Card className="border-emerald-200 bg-gradient-to-r from-emerald-50 to-blue-50">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <TrophyIcon className="h-12 w-12 text-emerald-600" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    🎉 Congratulations, {profile?.full_name}!
                  </h3>
                  <p className="text-gray-600">
                    You've completed {stats.totalCompleted} {stats.totalCompleted === 1 ? 'course' : 'courses'} and 
                    earned {stats.totalCompleted} {stats.totalCompleted === 1 ? 'certificate' : 'certificates'}. 
                    Keep up the excellent work!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Completed Courses & Certificates */}
        {completedCourses.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <TrophyIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No accomplishments yet
              </h3>
              <p className="text-gray-600 mb-4">
                Complete a course to earn your first certificate!
              </p>
              <Button onClick={() => navigate('/student/courses')}>
                Browse Courses
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Your Certificates ({completedCourses.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {completedCourses.map((course) => (
                <Card
                  key={course.id}
                  className="hover:shadow-xl transition-all duration-300 border-2 border-emerald-100 overflow-hidden"
                >
                  {/* Certificate Badge */}
                  <div className="relative h-48 bg-gradient-to-br from-emerald-500 via-blue-500 to-purple-500">
                    {course.course.thumbnail_url ? (
                      <div className="relative h-full">
                        <img
                          src={course.course.thumbnail_url}
                          alt={course.course.title}
                          className="w-full h-full object-cover opacity-50"
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="bg-white/90 backdrop-blur-sm rounded-full p-6 shadow-lg">
                            <AcademicCapIcon className="h-16 w-16 text-emerald-600" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <div className="bg-white/90 backdrop-blur-sm rounded-full p-6 shadow-lg">
                          <AcademicCapIcon className="h-16 w-16 text-emerald-600" />
                        </div>
                      </div>
                    )}
                    <div className="absolute top-3 right-3 bg-yellow-500 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center">
                      <TrophyIcon className="h-4 w-4 mr-1" />
                      Certificate
                    </div>
                  </div>

                  <CardHeader>
                    <CardTitle className="text-lg line-clamp-2">
                      {course.course.title}
                    </CardTitle>
                    <p className="text-sm text-gray-600">
                      by {course.course.teacher.full_name}
                    </p>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Completion Info */}
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="bg-gray-50 rounded p-2">
                        <div className="text-gray-600 text-xs">Completed</div>
                        <div className="font-semibold text-gray-900">
                          {new Date(course.completed_at).toLocaleDateString()}
                        </div>
                      </div>
                      {course.quiz_score !== null && (
                        <div className="bg-green-50 rounded p-2">
                          <div className="text-gray-600 text-xs">Quiz Score</div>
                          <div className="font-semibold text-green-700">
                            {course.quiz_score}%
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Stats */}
                    <div className="flex items-center justify-between text-sm text-gray-600 pt-2 border-t">
                      <span className="flex items-center">
                        <CheckCircleIcon className="h-4 w-4 mr-1 text-green-500" />
                        {course.total_lessons} lessons
                      </span>
                      <span className="flex items-center">
                        <ClockIcon className="h-4 w-4 mr-1" />
                        {course.progress_percentage}% complete
                      </span>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex space-x-2 pt-2">
                      <Button
                        className="flex-1"
                        onClick={() => navigate(`/student/certificate/${course.course_id}`)}
                      >
                        <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
                        View Certificate
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => navigate(`/student/courses/${course.course_id}`)}
                      >
                        Review
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Accomplishments;
