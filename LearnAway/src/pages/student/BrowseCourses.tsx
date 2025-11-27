import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { studentSidebarLinks } from '@/lib/studentNavigation';
import toast from 'react-hot-toast';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  BookOpenIcon,
  UserIcon,
  ClockIcon,
  AcademicCapIcon,
} from '@heroicons/react/24/outline';

interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  grade_level: string;
  duration_weeks: number;
  enrollment_count: number;
  subject: {
    name: string;
    icon: string;
    color: string;
  };
  teacher: {
    full_name: string;
  };
  lessons_count: number;
}

interface Subject {
  id: string;
  name: string;
  icon: string;
  color: string;
}

const BrowseCourses: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([]);

  const gradeLevels = ['Form 1', 'Form 2', 'Form 3', 'Form 4', 'Form 5', 'Form 6'];

  useEffect(() => {
    loadData();
  }, [user]);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, selectedSubject, selectedGrade, courses]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Fetch subjects
      const { data: subjectsData } = await supabase
        .from('subjects')
        .select('*')
        .order('name');

      // Fetch all published courses with counts
      const { data: coursesData } = await supabase
        .from('courses')
        .select(`
          id,
          title,
          description,
          thumbnail_url,
          grade_level,
          duration_weeks,
          teacher_id,
          subject_id
        `)
        .eq('status', 'published')
        .order('created_at', { ascending: false });

      // Fetch enrolled courses for current user
      if (user) {
        const { data: enrollmentsData } = await supabase
          .from('enrollments')
          .select('course_id')
          .eq('student_id', user.id)
          .eq('is_active', true);

        setEnrolledCourseIds(enrollmentsData?.map(e => e.course_id) || []);
      }

      // Get additional data for each course
      const enrichedCourses = await Promise.all(
        (coursesData || []).map(async (course: any) => {
          // Get subject
          const { data: subjectData } = await supabase
            .from('subjects')
            .select('name, icon, color')
            .eq('id', course.subject_id)
            .single();

          // Get teacher
          const { data: teacherData } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', course.teacher_id)
            .single();

          // Count lessons
          const { count: lessonsCount } = await supabase
            .from('lessons')
            .select('id', { count: 'exact', head: true })
            .eq('course_id', course.id);

          // Count enrollments
          const { count: enrollmentCount } = await supabase
            .from('enrollments')
            .select('id', { count: 'exact', head: true })
            .eq('course_id', course.id)
            .eq('is_active', true);

          return {
            ...course,
            subject: subjectData || { name: 'Unknown', icon: '📚', color: '#6B7280' },
            teacher: teacherData || { full_name: 'Unknown Teacher' },
            lessons_count: lessonsCount || 0,
            enrollment_count: enrollmentCount || 0,
          };
        })
      );

      setSubjects(subjectsData || []);
      setCourses(enrichedCourses);
      setFilteredCourses(enrichedCourses);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...courses];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(course =>
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.subject?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.teacher?.full_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Subject filter
    if (selectedSubject !== 'all') {
      filtered = filtered.filter(course => course.subject?.name === selectedSubject);
    }

    // Grade filter
    if (selectedGrade !== 'all') {
      filtered = filtered.filter(course => course.grade_level === selectedGrade);
    }

    setFilteredCourses(filtered);
  };

  const handleEnroll = async (courseId: string) => {
    if (!user) {
      toast.error('Please log in to enroll');
      return;
    }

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
        setEnrolledCourseIds([...enrolledCourseIds, courseId]);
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
        if (error.code === '23505') { // Unique constraint violation
          toast.error('You are already enrolled in this course');
          setEnrolledCourseIds([...enrolledCourseIds, courseId]);
        } else {
          throw error;
        }
        return;
      }

      setEnrolledCourseIds([...enrolledCourseIds, courseId]);
      toast.success('Successfully enrolled in course! 🎉');
      
      // Reload data to update counts
      loadData();
    } catch (error: any) {
      console.error('Error enrolling:', error);
      toast.error('Failed to enroll: ' + error.message);
    }
  };

  if (loading) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="Browse Courses">
        <div className="animate-pulse space-y-6">
          <div className="h-12 bg-gray-200 rounded-lg"></div>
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
    <DashboardLayout sidebarLinks={studentSidebarLinks} title="Browse Courses">
      <div className="space-y-4 md:space-y-6">
        {/* Header with Search */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search courses, subjects, or teachers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 sm:pl-10 pr-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <Button variant="outline" className="shrink-0" size="sm">
            <FunnelIcon className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
            <span className="hidden sm:inline">Filters</span>
          </Button>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4">
          {/* Subject Filter */}
          <div className="flex items-center space-x-2">
            <span className="text-xs sm:text-sm font-medium text-gray-700 whitespace-nowrap">Subject:</span>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="flex-1 sm:flex-initial px-2 sm:px-3 py-1 border border-gray-300 rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Subjects</option>
              {subjects.map(subject => (
                <option key={subject.id} value={subject.name}>
                  {subject.icon} {subject.name}
                </option>
              ))}
            </select>
          </div>

          {/* Grade Filter */}
          <div className="flex items-center space-x-2">
            <span className="text-xs sm:text-sm font-medium text-gray-700 whitespace-nowrap">Grade:</span>
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="flex-1 sm:flex-initial px-2 sm:px-3 py-1 border border-gray-300 rounded-lg text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Grades</option>
              {gradeLevels.map(grade => (
                <option key={grade} value={grade}>{grade}</option>
              ))}
            </select>
          </div>

          {/* Results Count */}
          <span className="text-xs sm:text-sm text-gray-600 self-center sm:ml-auto">
            {filteredCourses.length} course{filteredCourses.length !== 1 ? 's' : ''} found
          </span>
        </div>

        {/* Courses Grid */}
        {filteredCourses.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <BookOpenIcon className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No courses found</h3>
              <p className="text-sm sm:text-base text-gray-600 mb-4">Try adjusting your search or filters</p>
              <Button onClick={() => {
                setSearchQuery('');
                setSelectedSubject('all');
                setSelectedGrade('all');
              }}>
                Clear Filters
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredCourses.map((course) => {
              const isEnrolled = enrolledCourseIds.includes(course.id);
              
              return (
                <Card key={course.id} className="hover:shadow-lg transition-all duration-300 flex flex-col">
                  {/* Course Image */}
                  <div className="relative h-40 sm:h-48 overflow-hidden rounded-t-lg">
                    {course.thumbnail_url ? (
                      <img
                        src={course.thumbnail_url}
                        alt={course.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-5xl sm:text-6xl"
                        style={{ backgroundColor: course.subject?.color + '20' }}
                      >
                        {course.subject?.icon || '📚'}
                      </div>
                    )}
                    {isEnrolled && (
                      <div className="absolute top-2 right-2 bg-emerald-600 text-white text-xs px-2 py-1 rounded-full">
                        Enrolled
                      </div>
                    )}
                  </div>

                  <CardHeader className="pb-3 p-3 sm:p-6 sm:pb-3">
                    <div className="flex items-center flex-wrap gap-2 mb-2">
                      <span
                        className="text-xs font-medium px-2 py-1 rounded-full"
                        style={{
                          backgroundColor: course.subject?.color + '20',
                          color: course.subject?.color
                        }}
                      >
                        {course.subject?.name}
                      </span>
                      <span className="text-xs text-gray-500">{course.grade_level}</span>
                    </div>
                    <CardTitle className="text-base sm:text-lg line-clamp-2">{course.title}</CardTitle>
                    <CardDescription className="line-clamp-2 text-xs sm:text-sm">
                      {course.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex-1 flex flex-col p-3 sm:p-6 pt-0 sm:pt-0">
                    {/* Course Info */}
                    <div className="space-y-2 text-xs sm:text-sm text-gray-600 mb-4">
                      <div className="flex items-center">
                        <UserIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-2 text-gray-400 flex-shrink-0" />
                        <span className="truncate">{course.teacher?.full_name || 'Unknown Teacher'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <BookOpenIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-2 text-gray-400 flex-shrink-0" />
                          <span>{course.lessons_count} lessons</span>
                        </div>
                        <div className="flex items-center">
                          <ClockIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-2 text-gray-400 flex-shrink-0" />
                          <span>{course.duration_weeks} weeks</span>
                        </div>
                      </div>
                      <div className="flex items-center">
                        <AcademicCapIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-2 text-gray-400 flex-shrink-0" />
                        <span>{course.enrollment_count} students enrolled</span>
                      </div>
                    </div>

                    {/* Enroll Button */}
                    <Button
                      className="w-full mt-auto text-xs sm:text-sm"
                      size="sm"
                      variant={isEnrolled ? 'outline' : 'default'}
                      onClick={() => isEnrolled ? navigate(`/student/courses/${course.id}`) : handleEnroll(course.id)}
                    >
                      {isEnrolled ? 'View Course' : 'Enroll Now'}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default BrowseCourses;
