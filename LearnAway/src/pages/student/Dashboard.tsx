import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { studentSidebarLinks } from '@/lib/studentNavigation';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BookOpenIcon,
  ChartBarIcon,
  ClockIcon,
  AcademicCapIcon,
  PlayIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';

interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  grade_level: string;
  subject: {
    name: string;
    icon: string;
    color: string;
  };
  teacher: {
    full_name: string;
  };
  progress_percentage?: number;
  enrollment_id?: string;
}



interface StudentStats {
  enrolled_courses: number;
  completed_lessons: number;
  quiz_average: number;
  study_time_hours: number;
}

const StudentDashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [stats, setStats] = useState<StudentStats>({
    enrolled_courses: 0,
    completed_lessons: 0,
    quiz_average: 0,
    study_time_hours: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user) return;

    try {
      // Fetch enrolled courses with progress
      const { data: enrolledData } = await supabase
        .from('enrollments')
        .select(`
          id,
          progress_percentage,
          course_id
        `)
        .eq('student_id', user.id)
        .eq('is_active', true);

      // Get course details for enrolled courses
      const enrolledCourseIds = enrolledData?.map((e: any) => e.course_id).filter(Boolean) || [];
      
      let enrichedEnrolledCourses: any[] = [];
      if (enrolledCourseIds.length > 0) {
        const { data: coursesData } = await supabase
          .from('courses')
          .select('id, title, description, thumbnail_url, grade_level, subject_id, teacher_id')
          .in('id', enrolledCourseIds);

        enrichedEnrolledCourses = await Promise.all(
          (coursesData || []).map(async (course: any) => {
            const enrollment = enrolledData?.find((e: any) => e.course_id === course.id);
            
            const { data: subjectData } = await supabase
              .from('subjects')
              .select('name, icon, color')
              .eq('id', course.subject_id)
              .single();

            const { data: teacherData } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('id', course.teacher_id)
              .single();

            return {
              ...course,
              subject: subjectData || { name: 'Unknown', icon: '📚', color: '#6B7280' },
              teacher: teacherData || { full_name: 'Unknown Teacher' },
              progress_percentage: enrollment?.progress_percentage || 0,
              enrollment_id: enrollment?.id,
            };
          })
        );
      }

      // Fetch available courses (not enrolled)
      const { data: availableData, error: availableError } = await supabase
        .from('courses')
        .select('id, title, description, thumbnail_url, grade_level, subject_id, teacher_id')
        .eq('status', 'published')
        .not('id', 'in', enrolledCourseIds.length > 0 ? `(${enrolledCourseIds.join(',')})` : '(00000000-0000-0000-0000-000000000000)')
        .limit(6);

      console.log('📚 Enrolled course IDs:', enrolledCourseIds);
      console.log('✨ Available courses found:', availableData?.length || 0);
      if (availableError) console.error('❌ Error fetching available courses:', availableError);

      const enrichedAvailableCourses = await Promise.all(
        (availableData || []).map(async (course: any) => {
          const { data: subjectData } = await supabase
            .from('subjects')
            .select('name, icon, color')
            .eq('id', course.subject_id)
            .single();

          const { data: teacherData } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', course.teacher_id)
            .single();

          return {
            ...course,
            subject: subjectData || { name: 'Unknown', icon: '📚', color: '#6B7280' },
            teacher: teacherData || { full_name: 'Unknown Teacher' },
          };
        })
      );

      // Calculate stats - simplified queries without joins
      const { count: lessonsCompletedCount } = await supabase
        .from('lesson_progress')
        .select('id', { count: 'exact', head: true })
        .eq('student_id', user.id)
        .eq('is_completed', true);

      const { data: quizAttempts } = await supabase
        .from('quiz_attempts')
        .select('score, max_score')
        .eq('student_id', user.id);

      console.log('📝 Quiz attempts found:', quizAttempts?.length || 0);
      console.log('📊 Quiz data:', quizAttempts);

      // Calculate average from actual scores
      const totalScore = quizAttempts?.reduce((sum, attempt) => sum + attempt.score, 0) || 0;
      const totalMaxScore = quizAttempts?.reduce((sum, attempt) => sum + attempt.max_score, 0) || 0;
      const averageScore = totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0;

      console.log(`🎯 Score calculation: ${totalScore}/${totalMaxScore} = ${averageScore}%`);

      setEnrolledCourses(enrichedEnrolledCourses);
      setAvailableCourses(enrichedAvailableCourses);      
      setStats({
        enrolled_courses: enrolledData?.length || 0,
        completed_lessons: lessonsCompletedCount || 0,
        quiz_average: Math.round(averageScore),
        study_time_hours: 0, // Would calculate from lesson_progress time_spent_minutes
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const enrollInCourse = async (courseId: string) => {
    if (!user) return;

    try {
      // Check if already enrolled
      const { data: existing } = await supabase
        .from('enrollments')
        .select('id')
        .eq('student_id', user.id)
        .eq('course_id', courseId)
        .eq('is_active', true)
        .single();

      if (existing) {
        toast.error('You are already enrolled in this course');
        return;
      }

      const { error } = await supabase
        .from('enrollments')
        .insert([{
          student_id: user.id,
          course_id: courseId,
          is_active: true,
          progress_percentage: 0,
        }]);

      if (error) {
        if (error.code === '23505') {
          toast.error('You are already enrolled in this course');
        } else {
          throw error;
        }
        return;
      }
      
      toast.success('Successfully enrolled! 🎉');
      // Refresh data
      fetchDashboardData();
    } catch (error) {
      console.error('Error enrolling in course:', error);
      toast.error('Failed to enroll in course');
    }
  };

  if (loading) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="Dashboard">
        <div className="animate-pulse space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded-lg"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout sidebarLinks={studentSidebarLinks} title="Dashboard">
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-emerald-500 to-blue-600 rounded-2xl p-8 text-white shadow-lg">
          <h1 className="text-3xl font-bold mb-2">
            Welcome back, {profile?.full_name || 'Student'}! 👋
          </h1>
          <p className="text-emerald-50 text-lg">
            Ready to continue your learning journey?
          </p>
        </div>

        {/* Stats Cards - Only 3 now */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-emerald-100 hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">Enrolled Courses</CardTitle>
                <BookOpenIcon className="h-5 w-5 text-emerald-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.enrolled_courses}</div>
              <p className="text-xs text-gray-500 mt-1">Active courses</p>
            </CardContent>
          </Card>

          <Card className="border-blue-100 hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">Lessons Completed</CardTitle>
                <TrophyIcon className="h-5 w-5 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.completed_lessons}</div>
              <p className="text-xs text-gray-500 mt-1">Total lessons finished</p>
            </CardContent>
          </Card>

          <Card className="border-purple-100 hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">Quiz Average</CardTitle>
                <ChartBarIcon className="h-5 w-5 text-purple-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.quiz_average}%</div>
              <p className="text-xs text-gray-500 mt-1">Average score</p>
            </CardContent>
          </Card>
        </div>

        {/* Continue Learning & Recommended Courses */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Continue Learning - Takes 2 columns */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Continue Learning</h2>
                <p className="text-gray-600 text-sm">Pick up where you left off</p>
              </div>
              {enrolledCourses.length > 0 && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => navigate('/student/my-learning')}
                >
                  View All
                </Button>
              )}
            </div>

            {enrolledCourses.length === 0 ? (
              <Card className="text-center py-16 bg-gradient-to-br from-emerald-50 to-blue-50 border-emerald-200">
                <CardContent>
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 mb-4">
                    <BookOpenIcon className="h-8 w-8 text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Start Your Learning Journey</h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto">
                    Explore our wide range of courses and begin learning something new today!
                  </p>
                  <Button 
                    size="lg" 
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => navigate('/student/courses')}
                  >
                    <AcademicCapIcon className="h-5 w-5 mr-2" />
                    Browse Courses
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {enrolledCourses.slice(0, 4).map((course) => (
                  <Card 
                    key={course.id} 
                    className="hover:shadow-lg transition-all duration-300 border-l-4 cursor-pointer"
                    style={{ borderLeftColor: course.subject?.color }}
                    onClick={() => navigate(`/student/courses/${course.id}`)}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-center space-x-4">
                        <div 
                          className="w-20 h-20 rounded-xl flex items-center justify-center text-3xl shadow-md flex-shrink-0"
                          style={{ backgroundColor: course.subject?.color + '20' }}
                        >
                          {course.subject?.icon || '📚'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <h3 className="font-semibold text-gray-900 mb-1 text-lg">{course.title}</h3>
                              <p className="text-sm text-gray-600">
                                {course.subject?.name} • {course.teacher?.full_name}
                              </p>
                            </div>
                            <Button size="sm" className="ml-4 flex-shrink-0">
                              <PlayIcon className="h-4 w-4 mr-1" />
                              Continue
                            </Button>
                          </div>
                          <div className="flex items-center space-x-3 mt-3">
                            <div className="flex-1 bg-gray-200 rounded-full h-2.5">
                              <div 
                                className="h-2.5 rounded-full transition-all duration-500 bg-gradient-to-r from-emerald-500 to-emerald-600"
                                style={{ width: `${course.progress_percentage || 0}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-semibold text-emerald-600 flex-shrink-0">
                              {course.progress_percentage || 0}%
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Recommended Courses - Takes 1 column */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Recommended</h2>
                <p className="text-gray-600 text-sm">Courses for you</p>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => navigate('/student/courses')}
              >
                See More
              </Button>
            </div>

            <div className="space-y-4">
              {availableCourses.slice(0, 4).map((course) => (
                <Card 
                  key={course.id} 
                  className="hover:shadow-md transition-all duration-300 cursor-pointer group"
                  onClick={() => enrollInCourse(course.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <div 
                        className="w-14 h-14 rounded-lg flex items-center justify-center text-2xl shadow-sm flex-shrink-0"
                        style={{ backgroundColor: course.subject?.color + '20' }}
                      >
                        {course.subject?.icon || '📚'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2 group-hover:text-emerald-600 transition-colors">
                          {course.title}
                        </h3>
                        <p className="text-xs text-gray-600 mb-2">
                          {course.subject?.name}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                            {course.grade_level}
                          </span>
                          <span className="text-xs text-emerald-600 font-medium group-hover:underline">
                            Enroll →
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;