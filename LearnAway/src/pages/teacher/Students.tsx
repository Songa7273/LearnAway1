import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { teacherSidebarLinks } from '@/lib/navigation';
import toast from 'react-hot-toast';
import {
  MagnifyingGlassIcon,
  CheckCircleIcon,
  ClockIcon,
  UserIcon,
  UsersIcon,
  BookOpenIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';

interface Course {
  id: string;
  title: string;
  lessons_count: number;
}

interface Student {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
}

interface Enrollment {
  id: string;
  student_id: string;
  course_id: string;
  progress_percentage: number;
  last_accessed_at: string;
  enrolled_at: string;
  completed_at: string | null;
  student: Student;
  course: Course;
  completed_lessons: number;
  total_time_spent: number;
  quiz_attempts: number;
  average_quiz_score: number;
}

interface StudentProgress {
  student_id: string;
  student_name: string;
  student_email: string;
  student_avatar: string | null;
  enrollments: Enrollment[];
  total_courses: number;
  completed_courses: number;
  average_progress: number;
  total_time_spent: number;
  last_active: string;
}

const TeacherStudents: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<StudentProgress[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [viewMode, setViewMode] = useState<'students' | 'enrollments'>('students');

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    try {
      setLoading(true);
      await loadCourses();
      await loadEnrollments();
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load student data');
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('courses')
      .select(`
        id,
        title,
        lessons:lessons(count)
      `)
      .eq('teacher_id', user.id)
      .order('title');

    if (error) {
      console.error('Error fetching courses:', error);
      throw error;
    }

    const coursesWithCounts = (data || []).map((course: any) => ({
      ...course,
      lessons_count: Array.isArray(course.lessons) ? course.lessons[0]?.count || 0 : 0,
    }));

    setCourses(coursesWithCounts);
  };

  const loadEnrollments = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('enrollments')
      .select(`
        *,
        student:profiles (
          id,
          full_name,
          email,
          avatar_url
        ),
        course:courses!inner (
          id,
          title,
          teacher_id,
          lessons:lessons(count)
        )
      `)
      .eq('course.teacher_id', user.id)
      .order('enrolled_at', { ascending: false });

    if (error) {
      console.error('Error fetching enrollments:', error);
      throw error;
    }

    // Calculate additional metrics for each enrollment
    const enrichedEnrollments = await Promise.all(
      (data || []).map(async (enrollment: any) => {
        // Get lesson IDs for this course first
        const { data: lessonsData } = await supabase
          .from('lessons')
          .select('id')
          .eq('course_id', enrollment.course_id);

        const lessonIds = lessonsData?.map(l => l.id) || [];

        // Get completed lessons count using lesson IDs
        let completedLessons = 0;
        if (lessonIds.length > 0) {
          const { count } = await supabase
            .from('lesson_progress')
            .select('*', { count: 'exact', head: true })
            .eq('student_id', enrollment.student_id)
            .in('lesson_id', lessonIds)
            .eq('is_completed', true);
          
          completedLessons = count || 0;
        }

        // Get total time spent using lesson IDs
        let totalTimeSpent = 0;
        if (lessonIds.length > 0) {
          const { data: timeData } = await supabase
            .from('lesson_progress')
            .select('time_spent_minutes')
            .eq('student_id', enrollment.student_id)
            .in('lesson_id', lessonIds);

          totalTimeSpent = (timeData || []).reduce((sum: number, item: any) => 
            sum + (item.time_spent_minutes || 0), 0);
        }

        // Get quiz IDs for this course
        const { data: quizzesData } = await supabase
          .from('quizzes')
          .select('id')
          .eq('course_id', enrollment.course_id);

        const quizIds = quizzesData?.map(q => q.id) || [];

        // Get quiz attempts and average score using quiz IDs
        let quizAttempts = 0;
        let averageQuizScore = 0;
        
        if (quizIds.length > 0) {
          const { data: quizData } = await supabase
            .from('quiz_attempts')
            .select('score, max_score')
            .eq('student_id', enrollment.student_id)
            .in('quiz_id', quizIds);

          quizAttempts = quizData?.length || 0;
          averageQuizScore = quizData && quizData.length > 0 
            ? quizData.reduce((sum: number, attempt: any) => 
                sum + ((attempt.score / attempt.max_score) * 100), 0) / quizData.length
            : 0;
        }

        return {
          ...enrollment,
          course: {
            ...enrollment.course,
            lessons_count: Array.isArray(enrollment.course.lessons) 
              ? enrollment.course.lessons[0]?.count || 0 
              : 0,
          },
          completed_lessons: completedLessons,
          total_time_spent: totalTimeSpent,
          quiz_attempts: quizAttempts,
          average_quiz_score: Math.round(averageQuizScore),
        };
      })
    );

    setEnrollments(enrichedEnrollments);
    
    // Now load student progress after enrollments are set
    loadStudentProgressFromEnrollments(enrichedEnrollments);
  };

  const loadStudentProgressFromEnrollments = (enrollmentsList: Enrollment[]) => {
    // Group enrollments by student
    const studentMap = new Map<string, StudentProgress>();

    enrollmentsList.forEach((enrollment) => {
      const studentId = enrollment.student.id;
      
      if (!studentMap.has(studentId)) {
        studentMap.set(studentId, {
          student_id: studentId,
          student_name: enrollment.student.full_name,
          student_email: enrollment.student.email,
          student_avatar: enrollment.student.avatar_url,
          enrollments: [],
          total_courses: 0,
          completed_courses: 0,
          average_progress: 0,
          total_time_spent: 0,
          last_active: enrollment.last_accessed_at,
        });
      }

      const studentProgress = studentMap.get(studentId)!;
      studentProgress.enrollments.push(enrollment);
      studentProgress.total_courses++;
      
      if (enrollment.completed_at) {
        studentProgress.completed_courses++;
      }
      
      studentProgress.total_time_spent += enrollment.total_time_spent || 0;
      
      if (new Date(enrollment.last_accessed_at) > new Date(studentProgress.last_active)) {
        studentProgress.last_active = enrollment.last_accessed_at;
      }
    });

    // Calculate average progress for each student
    studentMap.forEach((student) => {
      if (student.enrollments.length > 0) {
        student.average_progress = Math.round(
          student.enrollments.reduce((sum, e) => sum + e.progress_percentage, 0) / 
          student.enrollments.length
        );
      }
    });

    setStudents(Array.from(studentMap.values()));
  };

  // Filter functions
  const filteredStudents = students.filter(student =>
    student.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.student_email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredEnrollments = enrollments.filter(enrollment => {
    // Check if student exists before accessing properties
    if (!enrollment.student) return false;
    
    const matchesSearch = enrollment.student.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      enrollment.student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      enrollment.course?.title?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCourse = selectedCourse ? enrollment.course_id === selectedCourse : true;
    
    return matchesSearch && matchesCourse;
  });  const getProgressColor = (percentage: number) => {
    if (percentage >= 80) return 'bg-emerald-500';
    if (percentage >= 60) return 'bg-yellow-500';
    if (percentage >= 40) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const formatTimeSpent = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <DashboardLayout sidebarLinks={teacherSidebarLinks} title="Student Progress">
        <div className="animate-pulse space-y-6">
          <div className="h-12 bg-gray-200 rounded-lg w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout sidebarLinks={teacherSidebarLinks} title="Student Progress">
      <div className="space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Student Progress</h1>
            <p className="text-sm sm:text-base text-gray-600">Monitor student enrollment and learning progress</p>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-3">
            <Button
              variant={viewMode === 'students' ? 'default' : 'outline'}
              onClick={() => setViewMode('students')}
              className="text-xs sm:text-sm"
            >
              <UsersIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">By </span>Students
            </Button>
            <Button
              variant={viewMode === 'enrollments' ? 'default' : 'outline'}
              onClick={() => setViewMode('enrollments')}
              className="text-xs sm:text-sm"
            >
              <BookOpenIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">By </span>Enrollments
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          <Card className="border-emerald-100">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-900">{students.length}</div>
                  <div className="text-xs sm:text-sm text-gray-600">Total Students</div>
                </div>
                <UsersIcon className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-900">{enrollments.length}</div>
                  <div className="text-xs sm:text-sm text-gray-600">Total Enrollments</div>
                </div>
                <BookOpenIcon className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-900">
                    {enrollments.filter(e => e.completed_at).length}
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">Completed Courses</div>
                </div>
                <CheckCircleIcon className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-900">
                    {enrollments.length > 0 
                      ? Math.round(enrollments.reduce((sum, e) => sum + e.progress_percentage, 0) / enrollments.length)
                      : 0}%
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">Avg Progress</div>
                </div>
                <ChartBarIcon className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="border-emerald-100">
          <CardContent className="p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
              <div className="flex-1">
                <div className="relative">
                  <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search students..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              {viewMode === 'enrollments' && (
                <div className="w-full sm:w-64">
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    className="w-full px-3 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">All Courses</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Content */}
        {viewMode === 'students' ? (
          // Students View
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredStudents.map((student) => (
              <Card key={student.student_id} className="hover:shadow-lg transition-all duration-300 border-emerald-100">
                <CardHeader className="pb-3 sm:pb-4">
                  <div className="flex items-start space-x-2 sm:space-x-3">
                    {student.student_avatar ? (
                      <img
                        src={student.student_avatar}
                        alt={student.student_name}
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                        <UserIcon className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base sm:text-lg truncate">{student.student_name}</CardTitle>
                      <CardDescription className="text-xs sm:text-sm truncate">{student.student_email}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:gap-4 text-sm">
                    <div className="text-center p-2 bg-gray-50 rounded">
                      <div className="font-bold text-base sm:text-lg text-gray-900">{student.total_courses}</div>
                      <div className="text-xs sm:text-sm text-gray-600">Enrolled</div>
                    </div>
                    <div className="text-center p-2 bg-gray-50 rounded">
                      <div className="font-bold text-base sm:text-lg text-gray-900">{student.completed_courses}</div>
                      <div className="text-xs sm:text-sm text-gray-600">Completed</div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs sm:text-sm font-medium text-gray-600">Overall Progress</span>
                      <span className="text-xs sm:text-sm font-bold text-gray-900">{student.average_progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${getProgressColor(student.average_progress)}`}
                        style={{ width: `${student.average_progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs sm:text-sm text-gray-600 gap-1 sm:gap-0">
                    <div className="flex items-center">
                      <ClockIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                      {formatTimeSpent(student.total_time_spent)}
                    </div>
                    <div className="text-xs">
                      Last: {formatDate(student.last_active)}
                    </div>
                  </div>

                  <div className="pt-2">
                    <h4 className="text-xs sm:text-sm font-medium text-gray-900 mb-2">Course Progress:</h4>
                    <div className="space-y-1">
                      {student.enrollments.slice(0, 3).map((enrollment) => (
                        <div key={enrollment.id} className="flex items-center justify-between text-xs">
                          <span className="truncate flex-1 mr-2">{enrollment.course.title}</span>
                          <span className="font-medium">{enrollment.progress_percentage}%</span>
                        </div>
                      ))}
                      {student.enrollments.length > 3 && (
                        <div className="text-xs text-gray-500">
                          +{student.enrollments.length - 3} more courses
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          // Enrollments View
          <div className="space-y-3 sm:space-y-4">
            {filteredEnrollments.map((enrollment) => (
              <Card key={enrollment.id} className="border-emerald-100">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                      {enrollment.student.avatar_url ? (
                        <img
                          src={enrollment.student.avatar_url}
                          alt={enrollment.student.full_name}
                          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                          <UserIcon className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600" />
                        </div>
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">{enrollment.student.full_name}</h3>
                        <p className="text-xs sm:text-sm text-gray-600 truncate">{enrollment.student.email}</p>
                        <p className="text-xs sm:text-sm font-medium text-emerald-600 truncate">{enrollment.course.title}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6 text-center">
                      <div>
                        <div className="text-base sm:text-lg font-bold text-gray-900">{enrollment.progress_percentage}%</div>
                        <div className="text-xs text-gray-600">Progress</div>
                        <div className="w-full sm:w-16 bg-gray-200 rounded-full h-2 mt-1 mx-auto">
                          <div
                            className={`h-2 rounded-full ${getProgressColor(enrollment.progress_percentage)}`}
                            style={{ width: `${enrollment.progress_percentage}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="text-base sm:text-lg font-bold text-gray-900">
                          {enrollment.completed_lessons}/{enrollment.course.lessons_count}
                        </div>
                        <div className="text-xs text-gray-600">Lessons</div>
                      </div>

                      <div>
                        <div className="text-base sm:text-lg font-bold text-gray-900">{formatTimeSpent(enrollment.total_time_spent)}</div>
                        <div className="text-xs text-gray-600">Time</div>
                      </div>

                      <div>
                        <div className="text-base sm:text-lg font-bold text-gray-900">
                          {enrollment.quiz_attempts > 0 ? `${enrollment.average_quiz_score}%` : 'N/A'}
                        </div>
                        <div className="text-xs text-gray-600">Quiz Avg</div>
                      </div>
                    </div>

                    <div className="text-left lg:text-right text-xs sm:text-sm text-gray-600 lg:ml-6 pt-3 lg:pt-0 border-t lg:border-t-0">
                      <div>Enrolled: {formatDate(enrollment.enrolled_at)}</div>
                      <div>Last: {formatDate(enrollment.last_accessed_at)}</div>
                      {enrollment.completed_at && (
                        <div className="text-emerald-600 font-medium">
                          Done: {formatDate(enrollment.completed_at)}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Empty state */}
        {(viewMode === 'students' ? filteredStudents.length === 0 : filteredEnrollments.length === 0) && (
          <Card className="text-center py-12">
            <CardContent>
              <UsersIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No students found</h3>
              <p className="text-gray-600">
                {searchTerm || selectedCourse 
                  ? 'Try adjusting your search or filter criteria'
                  : 'Students will appear here when they enroll in your courses'
                }
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default TeacherStudents;