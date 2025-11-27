import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { studentSidebarLinks } from '@/lib/studentNavigation';
import toast from 'react-hot-toast';
import {
  BookOpenIcon,
  CheckCircleIcon,
  PlayCircleIcon,
  DocumentTextIcon,
  AcademicCapIcon,
  ClockIcon,
  TrophyIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';

interface Lesson {
  id: string;
  title: string;
  content: string;
  video_url: string | null;
  audio_url: string | null;
  document_url: string | null;
  order_index: number;
  duration_minutes: number;
  is_completed?: boolean;
  progress_id?: string;
}

interface Quiz {
  id: string;
  title: string;
  description: string;
  passing_score: number;
  time_limit_minutes: number;
  questions_count?: number;
  best_score?: number;
  attempts_count?: number;
}

interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  duration_weeks: number;
  difficulty_level: string;
  subject: {
    name: string;
    icon: string;
    color: string;
  };
  teacher: {
    full_name: string;
  };
}

interface Enrollment {
  id: string;
  progress: number;
  status: string;
  enrolled_at: string;
}

const StudentCourseView: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);

  useEffect(() => {
    if (user && courseId) {
      loadCourseData();
    }
  }, [user, courseId]);

  const loadCourseData = async () => {
    if (!user || !courseId) return;

    try {
      setLoading(true);

      // Load course details with teacher info
      const { data: courseData, error: courseError } = await supabase
        .from('courses')
        .select(`
          *,
          subject:subjects (name, icon, color)
        `)
        .eq('id', courseId)
        .single();

      if (courseError) throw courseError;

      // Get teacher info separately
      const { data: teacherData } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', courseData.teacher_id)
        .single();

      setCourse({
        ...courseData,
        subject: Array.isArray(courseData.subject) ? courseData.subject[0] : courseData.subject,
        teacher: teacherData || { full_name: 'Unknown Teacher' },
      });

      // Load enrollment
      const { data: enrollmentData, error: enrollmentError } = await supabase
        .from('enrollments')
        .select('*')
        .eq('student_id', user.id)
        .eq('course_id', courseId)
        .eq('is_active', true)
        .single();

      if (enrollmentError && enrollmentError.code !== 'PGRST116') throw enrollmentError;
      
      console.log('Enrollment data from DB:', enrollmentData);
      
      // Transform enrollment data
      const transformedEnrollment = enrollmentData ? {
        ...enrollmentData,
        progress: enrollmentData.progress_percentage || 0,
        status: enrollmentData.is_active ? 'active' : 'inactive'
      } : null;
      
      console.log('Transformed enrollment:', transformedEnrollment);
      
      setEnrollment(transformedEnrollment);

      // Load lessons with completion status
      const { data: lessonsData, error: lessonsError } = await supabase
        .from('lessons')
        .select('*')
        .eq('course_id', courseId)
        .order('order_index', { ascending: true });

      if (lessonsError) throw lessonsError;

      // Get lesson progress for this course's lessons only
      const lessonIds = lessonsData.map(l => l.id);
      const { data: progressData } = await supabase
        .from('lesson_progress')
        .select('lesson_id, is_completed, id')
        .eq('student_id', user.id)
        .in('lesson_id', lessonIds);

      const lessonsWithProgress = lessonsData.map(lesson => ({
        ...lesson,
        is_completed: progressData?.find(p => p.lesson_id === lesson.id)?.is_completed || false,
        progress_id: progressData?.find(p => p.lesson_id === lesson.id)?.id,
      }));

      setLessons(lessonsWithProgress);
      if (lessonsWithProgress.length > 0 && !selectedLesson) {
        setSelectedLesson(lessonsWithProgress[0]);
      }

      // Load quizzes with attempt info
      const { data: quizzesData, error: quizzesError } = await supabase
        .from('quizzes')
        .select('*')
        .eq('course_id', courseId)
        .order('created_at', { ascending: true });

      if (quizzesError) throw quizzesError;

      // Get quiz attempts
      const { data: attemptsData } = await supabase
        .from('quiz_attempts')
        .select('quiz_id, score, max_score')
        .eq('student_id', user.id);

      // Count questions for each quiz
      const quizzesWithInfo = await Promise.all(
        (quizzesData || []).map(async (quiz) => {
          const { count } = await supabase
            .from('quiz_questions')
            .select('id', { count: 'exact', head: true })
            .eq('quiz_id', quiz.id);

          const quizAttempts = attemptsData?.filter(a => a.quiz_id === quiz.id) || [];
          const bestScore = quizAttempts.length > 0
            ? Math.max(...quizAttempts.map(a => (a.score / a.max_score) * 100))
            : undefined;

          return {
            ...quiz,
            questions_count: count || 0,
            attempts_count: quizAttempts.length,
            best_score: bestScore,
          };
        })
      );

      setQuizzes(quizzesWithInfo);
    } catch (error: any) {
      console.error('Error loading course data:', error);
      toast.error('Failed to load course data');
    } finally {
      setLoading(false);
    }
  };

  const markLessonComplete = async (lesson: Lesson) => {
    if (!user || !enrollment) return;

    // Check if previous lesson is completed (sequential completion)
    const currentIndex = lessons.findIndex(l => l.id === lesson.id);
    if (currentIndex > 0) {
      const previousLesson = lessons[currentIndex - 1];
      if (!previousLesson.is_completed) {
        toast.error('Please complete the previous lesson first');
        return;
      }
    }

    try {
      if (lesson.progress_id) {
        // Update existing progress
        const { error } = await supabase
          .from('lesson_progress')
          .update({ 
            is_completed: true, 
            completed_at: new Date().toISOString(),
            time_spent_minutes: lesson.duration_minutes
          })
          .eq('id', lesson.progress_id);

        if (error) throw error;
      } else {
        // Create new progress record - make sure all required fields are included
        const { error } = await supabase
          .from('lesson_progress')
          .insert([{
            student_id: user.id,
            lesson_id: lesson.id,
            is_completed: true,
            completed_at: new Date().toISOString(),
            time_spent_minutes: lesson.duration_minutes || 0,
          }]);

        if (error) {
          console.error('Insert error details:', error);
          throw error;
        }
      }

      // Update enrollment progress
      const completedCount = lessons.filter(l => l.is_completed || l.id === lesson.id).length;
      const progress = (completedCount / lessons.length) * 100;

      console.log('Progress calculation:', {
        completedCount,
        totalLessons: lessons.length,
        progress: Math.round(progress),
        enrollmentId: enrollment.id,
        enrollment: enrollment,
        allLessons: lessons.map(l => ({ id: l.id, title: l.title, is_completed: l.is_completed }))
      });

      console.log('About to update enrollment with ID:', enrollment.id);

      const { data: updateData, error: enrollmentError } = await supabase
        .from('enrollments')
        .update({ 
          progress_percentage: Math.round(progress),
          is_active: true,
          last_accessed_at: new Date().toISOString()
        })
        .eq('id', enrollment.id)
        .select();

      console.log('Update result - data:', updateData, 'error:', enrollmentError);

      if (enrollmentError) {
        console.error('Enrollment update error:', enrollmentError);
        throw enrollmentError;
      }

      console.log('Enrollment updated successfully:', updateData);

      toast.success('Lesson completed! 🎉');
      
      // Reload course data to update UI
      await loadCourseData();
    } catch (error: any) {
      console.error('Error marking lesson complete:', error);
      toast.error('Failed to update progress: ' + (error.message || 'Unknown error'));
    }
  };

  const getDifficultyColor = (level: string) => {
    switch (level) {
      case 'beginner': return 'bg-green-100 text-green-800';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="Course">
        <div className="animate-pulse space-y-6">
          <div className="h-48 bg-gray-200 rounded-lg"></div>
          <div className="grid grid-cols-3 gap-6">
            <div className="col-span-2 h-96 bg-gray-200 rounded-lg"></div>
            <div className="h-96 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!course || !enrollment) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="Course">
        <Card className="text-center py-12">
          <CardContent>
            <BookOpenIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Course not found</h3>
            <p className="text-gray-600 mb-6">You may not be enrolled in this course</p>
            <Button onClick={() => navigate('/student/dashboard')}>
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  const completedLessons = lessons.filter(l => l.is_completed).length;
  const totalLessons = lessons.length;

  return (
    <DashboardLayout sidebarLinks={studentSidebarLinks} title={course.title}>
      <div className="space-y-4 md:space-y-6">
        {/* Course Header */}
        <Card className="border-emerald-100">
          <CardContent className="p-4 md:p-6">
            <div className="flex flex-col sm:flex-row items-start justify-between gap-3 mb-4">
              <Button variant="outline" size="sm" onClick={() => navigate('/student/dashboard')}>
                <ArrowLeftIcon className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Back to Dashboard</span>
                <span className="sm:hidden">Back</span>
              </Button>
              <span className={`px-3 py-1 rounded-full text-xs sm:text-sm font-medium ${getDifficultyColor(course.difficulty_level)}`}>
                {course.difficulty_level}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6">
              {course.thumbnail_url && (
                <img
                  src={course.thumbnail_url}
                  alt={course.title}
                  className="w-full sm:w-24 md:w-32 h-32 sm:h-24 md:h-32 rounded-lg object-cover"
                />
              )}
              <div className="flex-1 min-w-0">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-2">{course.title}</h1>
                <p className="text-sm md:text-base text-gray-600 mb-4">{course.description}</p>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-xs sm:text-sm text-gray-600">
                  <div className="flex items-center">
                    <BookOpenIcon className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">{course.subject?.name}</span>
                  </div>
                  <div className="flex items-center">
                    <AcademicCapIcon className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">{course.teacher?.full_name}</span>
                  </div>
                  <div className="flex items-center">
                    <ClockIcon className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-emerald-600 flex-shrink-0" />
                    <span>{course.duration_weeks} weeks</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4 md:mt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs sm:text-sm font-medium text-gray-700">Course Progress</span>
                <span className="text-xs sm:text-sm font-medium text-emerald-600">{enrollment.progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 sm:h-3">
                <div
                  className="bg-emerald-600 h-2 sm:h-3 rounded-full transition-all duration-500"
                  style={{ width: `${enrollment.progress}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {completedLessons} of {totalLessons} lessons completed
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Lesson Content Area */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            {selectedLesson && (
              <Card className="border-emerald-100">
                <CardHeader className="p-4 md:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <CardTitle className="text-lg sm:text-xl md:text-2xl pr-2">{selectedLesson.title}</CardTitle>
                    {selectedLesson.is_completed && (
                      <span className="flex items-center text-green-600 text-xs sm:text-sm font-medium whitespace-nowrap">
                        <CheckCircleIcon className="h-4 w-4 sm:h-5 sm:w-5 mr-1" />
                        Completed
                      </span>
                    )}
                  </div>
                  <CardDescription className="text-xs sm:text-sm">
                    <ClockIcon className="h-3 w-3 sm:h-4 sm:w-4 inline mr-1" />
                    {selectedLesson.duration_minutes} minutes
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 md:space-y-6 p-4 md:p-6">
                  {/* Video Section */}
                  {selectedLesson.video_url && (
                    <div className="aspect-video w-full bg-black rounded-lg overflow-hidden">
                      <iframe
                        src={selectedLesson.video_url.replace('watch?v=', 'embed/')}
                        title={selectedLesson.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}

                  {/* Document Link */}
                  {selectedLesson.document_url && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center">
                          <DocumentTextIcon className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600 mr-2 sm:mr-3 flex-shrink-0" />
                          <div className="min-w-0">
                            <div className="font-medium text-sm sm:text-base text-gray-900">Course Document</div>
                            <div className="text-xs sm:text-sm text-gray-600">Additional reading material</div>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto"
                          onClick={() => window.open(selectedLesson.document_url!, '_blank')}
                        >
                          <ArrowRightIcon className="h-4 w-4 mr-2" />
                          <span className="text-xs sm:text-sm">Open Document</span>
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Lesson Content */}
                  <div className="prose prose-sm sm:prose max-w-none">
                    <div 
                      className="text-sm sm:text-base text-gray-700 leading-relaxed whitespace-pre-wrap"
                      dangerouslySetInnerHTML={{ __html: selectedLesson.content }}
                    />
                  </div>
                </CardContent>
                <div className="p-4 md:p-6 border-t">
                  {!selectedLesson.is_completed && (
                    <Button 
                      onClick={() => markLessonComplete(selectedLesson)}
                      className="w-full text-sm sm:text-base"
                    >
                      <CheckCircleIcon className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                      Mark as Complete
                    </Button>
                  )}
                </div>
              </Card>
            )}

            {/* Quizzes Section */}
            {quizzes.length > 0 && (
              <Card className="border-emerald-100">
                <CardHeader className="p-4 md:p-6">
                  <CardTitle className="flex items-center text-base sm:text-lg md:text-xl">
                    <DocumentTextIcon className="h-5 w-5 sm:h-6 sm:w-6 mr-2 text-emerald-600" />
                    Course Quizzes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 p-4 md:p-6">
                  {quizzes.map((quiz) => (
                    <Card key={quiz.id} className="border hover:shadow-md transition-shadow">
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-sm sm:text-base text-gray-900 mb-1">{quiz.title}</h4>
                            <p className="text-xs sm:text-sm text-gray-600 mb-2 line-clamp-2">{quiz.description}</p>
                            <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs text-gray-500">
                              <span>{quiz.questions_count} questions</span>
                              <span>⏱️ {quiz.time_limit_minutes} min</span>
                              <span>📊 Passing: {quiz.passing_score}%</span>
                              {quiz.best_score !== undefined && (
                                <span className="text-emerald-600 font-medium">
                                  Best: {Math.round(quiz.best_score)}%
                                </span>
                              )}
                            </div>
                          </div>
                          {(quiz.questions_count || 0) === 0 ? (
                            <div className="text-xs text-yellow-600 bg-yellow-50 px-3 py-2 rounded whitespace-nowrap">
                              Not Ready
                            </div>
                          ) : (
                            <Button 
                              size="sm"
                              className="w-full sm:w-auto text-xs sm:text-sm"
                              onClick={() => navigate(`/student/quiz/${quiz.id}`)}
                            >
                              {(quiz.attempts_count || 0) > 0 ? 'Retake' : 'Start Quiz'}
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar - Lessons List */}
          <div className="space-y-4 md:space-y-6">
            <Card className="border-emerald-100">
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="flex items-center text-base sm:text-lg">
                  <BookOpenIcon className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-emerald-600" />
                  Course Lessons
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-4 md:p-6">
                {lessons.map((lesson, index) => {
                  // Check if lesson is accessible (completed or first uncompleted)
                  const isAccessible = index === 0 || lessons[index - 1].is_completed;
                  const isLocked = !isAccessible && !lesson.is_completed;

                  return (
                    <button
                      key={lesson.id}
                      onClick={() => isAccessible && setSelectedLesson(lesson)}
                      disabled={isLocked}
                      className={`w-full text-left p-2.5 sm:p-3 rounded-lg transition-all ${
                        isLocked
                          ? 'bg-gray-100 cursor-not-allowed opacity-60'
                          : selectedLesson?.id === lesson.id
                          ? 'bg-emerald-50 border-2 border-emerald-500'
                          : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                      }`}
                    >
                      <div className="flex items-start space-x-2 sm:space-x-3">
                        <div className="flex-shrink-0 mt-0.5 sm:mt-1">
                          {lesson.is_completed ? (
                            <CheckCircleIcon className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
                          ) : isLocked ? (
                            <svg className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                          ) : (
                            <PlayCircleIcon className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-500" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500">Lesson {index + 1}</span>
                            <span className="text-xs text-gray-500">{lesson.duration_minutes}m</span>
                          </div>
                          <p className={`text-xs sm:text-sm font-medium line-clamp-2 sm:truncate ${
                            isLocked ? 'text-gray-400' : lesson.is_completed ? 'text-gray-700' : 'text-gray-900'
                          }`}>
                            {lesson.title}
                          </p>
                          {isLocked && (
                            <p className="text-xs text-gray-400 mt-1">Complete previous lesson</p>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Certificate Card */}
            {enrollment.progress === 100 && (
              <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50 to-green-50">
                <CardContent className="p-4 sm:p-6 text-center">
                  <TrophyIcon className="h-10 w-10 sm:h-12 sm:w-12 text-emerald-600 mx-auto mb-3" />
                  <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2">Congratulations! 🎉</h3>
                  <p className="text-xs sm:text-sm text-gray-600 mb-4">
                    You've completed this course!
                  </p>
                  <Button className="w-full text-sm sm:text-base">
                    <AcademicCapIcon className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                    Download Certificate
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentCourseView;
