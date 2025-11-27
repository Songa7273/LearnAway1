import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { teacherSidebarLinks } from '@/lib/navigation';
import toast from 'react-hot-toast';
import {
  BookOpenIcon,
  UsersIcon,
  PlusIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  PlayIcon,
  ClockIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

interface Subject {
  id: string;
  name: string;
  icon: string;
  color: string;
}

interface Course {
  id: string;
  title: string;
  description: string;
  subject_id: string;
  thumbnail_url: string | null;
  duration_weeks: number;
  difficulty_level: string;
  status: 'draft' | 'published' | 'archived';
  enrollment_count: number;
  created_at: string;
  updated_at: string;
  subject: Subject;
  lessons_count?: number;
  quizzes_count?: number;
}

interface CourseFormData {
  title: string;
  description: string;
  subject_id: string;
  thumbnail_url: string;
  duration_weeks: number;
  difficulty_level: string;
}

const TeacherCourses: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [formData, setFormData] = useState<CourseFormData>({
    title: '',
    description: '',
    subject_id: '',
    thumbnail_url: '',
    duration_weeks: 4,
    difficulty_level: 'beginner',
  });

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([loadCourses(), loadSubjects()]);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async () => {
    if (!user) return;

    const { data: coursesData, error } = await supabase
      .from('courses')
      .select(`
        *,
        subject:subjects (
          id,
          name,
          icon,
          color
        )
      `)
      .eq('teacher_id', user.id)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Error fetching courses:', error);
      throw error;
    }

    // Get lesson and quiz counts for each course
    const coursesWithCounts = await Promise.all(
      (coursesData || []).map(async (course) => {
        const [lessonsResult, quizzesResult] = await Promise.all([
          supabase
            .from('lessons')
            .select('id', { count: 'exact' })
            .eq('course_id', course.id),
          supabase
            .from('quizzes')
            .select('id', { count: 'exact' })
            .eq('course_id', course.id)
        ]);

        return {
          ...course,
          lessons_count: lessonsResult.count || 0,
          quizzes_count: quizzesResult.count || 0,
        };
      })
    );

    setCourses(coursesWithCounts);
  };

  const loadSubjects = async () => {
    const { data, error } = await supabase
      .from('subjects')
      .select('id, name, icon, color')
      .order('name');

    if (error) {
      console.error('Error fetching subjects:', error);
      throw error;
    }

    setSubjects(data || []);
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('courses')
        .insert({
          ...formData,
          teacher_id: user.id,
          status: 'draft',
        })
        .select(`
          *,
          subject:subjects (
            id,
            name,
            icon,
            color
          )
        `)
        .single();

      if (error) throw error;

      const newCourse = {
        ...data,
        lessons_count: 0,
        quizzes_count: 0,
      };

      setCourses(prev => [newCourse, ...prev]);
      setShowCreateModal(false);
      resetForm();
      toast.success('Course created successfully!');
    } catch (error: any) {
      console.error('Error creating course:', error);
      toast.error('Failed to create course: ' + error.message);
    }
  };

  const handleUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse || !user) return;

    try {
      const { data, error } = await supabase
        .from('courses')
        .update(formData)
        .eq('id', editingCourse.id)
        .select(`
          *,
          subject:subjects (
            id,
            name,
            icon,
            color
          )
        `)
        .single();

      if (error) throw error;

      const updatedCourse = {
        ...data,
        lessons_count: editingCourse.lessons_count,
        quizzes_count: editingCourse.quizzes_count,
      };

      setCourses(prev => 
        prev.map(course => 
          course.id === editingCourse.id ? updatedCourse : course
        )
      );
      setEditingCourse(null);
      resetForm();
      toast.success('Course updated successfully!');
    } catch (error: any) {
      console.error('Error updating course:', error);
      toast.error('Failed to update course: ' + error.message);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('courses')
        .delete()
        .eq('id', courseId);

      if (error) throw error;

      setCourses(prev => prev.filter(course => course.id !== courseId));
      toast.success('Course deleted successfully!');
    } catch (error: any) {
      console.error('Error deleting course:', error);
      toast.error('Failed to delete course: ' + error.message);
    }
  };

  const handlePublishCourse = async (courseId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'published' ? 'draft' : 'published';
    
    try {
      const { error } = await supabase
        .from('courses')
        .update({ status: newStatus })
        .eq('id', courseId);

      if (error) throw error;

      setCourses(prev => 
        prev.map(course => 
          course.id === courseId 
            ? { ...course, status: newStatus as 'draft' | 'published' | 'archived' }
            : course
        )
      );
      
      toast.success(`Course ${newStatus === 'published' ? 'published' : 'unpublished'} successfully!`);
    } catch (error: any) {
      console.error('Error updating course status:', error);
      toast.error('Failed to update course status');
    }
  };

  const loadEnrolledStudents = async (courseId: string) => {
    setLoadingStudents(true);
    try {
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
          id,
          enrolled_at,
          progress,
          status,
          student:profiles!enrollments_student_id_fkey (
            id,
            full_name,
            email,
            avatar_url
          )
        `)
        .eq('course_id', courseId)
        .order('enrolled_at', { ascending: false });

      if (error) throw error;

      setEnrolledStudents(data || []);
    } catch (error: any) {
      console.error('Error loading enrolled students:', error);
      toast.error('Failed to load students');
    } finally {
      setLoadingStudents(false);
    }
  };

  const openStudentsModal = async (course: Course) => {
    setSelectedCourse(course);
    setShowStudentsModal(true);
    await loadEnrolledStudents(course.id);
  };

  const closeStudentsModal = () => {
    setShowStudentsModal(false);
    setSelectedCourse(null);
    setEnrolledStudents([]);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    try {
      setUploadingImage(true);

      // Create unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Math.random().toString(36).substring(2)}.${fileExt}`;

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from('course-images')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('course-images')
        .getPublicUrl(fileName);

      setFormData(prev => ({ ...prev, thumbnail_url: publicUrl }));
      setImagePreview(publicUrl);
      toast.success('Image uploaded successfully!');
    } catch (error: any) {
      console.error('Error uploading image:', error);
      toast.error('Failed to upload image: ' + error.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      subject_id: '',
      thumbnail_url: '',
      duration_weeks: 4,
      difficulty_level: 'beginner',
    });
    setImagePreview('');
  };

  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    setFormData({
      title: course.title,
      description: course.description,
      subject_id: course.subject_id,
      thumbnail_url: course.thumbnail_url || '',
      duration_weeks: course.duration_weeks,
      difficulty_level: course.difficulty_level,
    });
    setImagePreview(course.thumbnail_url || '');
    setShowCreateModal(true);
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
      <DashboardLayout sidebarLinks={teacherSidebarLinks} title="My Courses">
        <div className="animate-pulse space-y-6">
          <div className="h-12 bg-gray-200 rounded-lg w-1/3"></div>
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
    <DashboardLayout sidebarLinks={teacherSidebarLinks} title="My Courses">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Courses</h1>
            <p className="text-gray-600">Create and manage your courses</p>
          </div>
          <Button onClick={() => setShowCreateModal(true)}>
            <PlusIcon className="h-4 w-4 mr-2" />
            Create Course
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-emerald-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">{courses.length}</div>
                  <div className="text-sm text-gray-600">Total Courses</div>
                </div>
                <BookOpenIcon className="h-8 w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {courses.filter(c => c.status === 'published').length}
                  </div>
                  <div className="text-sm text-gray-600">Published</div>
                </div>
                <PlayIcon className="h-8 w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {courses.reduce((sum, course) => sum + course.enrollment_count, 0)}
                  </div>
                  <div className="text-sm text-gray-600">Total Students</div>
                </div>
                <UsersIcon className="h-8 w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {courses.reduce((sum, course) => sum + (course.lessons_count || 0), 0)}
                  </div>
                  <div className="text-sm text-gray-600">Total Lessons</div>
                </div>
                <ClockIcon className="h-8 w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Courses Grid */}
        {courses.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <BookOpenIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No courses yet</h3>
              <p className="text-gray-600 mb-4">Create your first course to start teaching</p>
              <Button onClick={() => setShowCreateModal(true)}>
                <PlusIcon className="h-4 w-4 mr-2" />
                Create Your First Course
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <Card key={course.id} className="hover:shadow-lg transition-all duration-300 border-emerald-100 overflow-hidden">
                {/* Course Thumbnail */}
                {course.thumbnail_url ? (
                  <div className="relative h-40 overflow-hidden bg-gray-100">
                    <img 
                      src={course.thumbnail_url} 
                      alt={course.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                        (e.target as HTMLImageElement).parentElement!.classList.add('hidden');
                      }}
                    />
                    {getStatusBadge(course.status)}
                  </div>
                ) : null}

                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div 
                      className="w-12 h-12 rounded-lg flex items-center justify-center text-xl"
                      style={{ backgroundColor: course.subject.color + '20' }}
                    >
                      {course.subject.icon}
                    </div>
                    {!course.thumbnail_url && getStatusBadge(course.status)}
                  </div>
                  <CardTitle className="text-lg line-clamp-2">{course.title}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {course.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>{course.subject.name}</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(course.difficulty_level)}`}>
                      {course.difficulty_level}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>{course.enrollment_count} students</span>
                    <span>{course.duration_weeks} weeks</span>
                  </div>
                  
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <span>{course.lessons_count || 0} lessons</span>
                    <span>{course.quizzes_count || 0} quizzes</span>
                  </div>

                  {/* View Students Button */}
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => openStudentsModal(course)}
                    className="w-full border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                  >
                    <UsersIcon className="h-4 w-4 mr-2" />
                    View Students ({course.enrollment_count})
                  </Button>

                  <div className="flex items-center space-x-2 pt-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => window.location.href = `/teacher/courses/${course.id}`}
                      className="flex-1"
                    >
                      <PencilIcon className="h-4 w-4 mr-1" />
                      Add Lessons
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEditModal(course)}>
                      <PencilIcon className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button 
                      size="sm" 
                      onClick={() => handlePublishCourse(course.id, course.status)}
                      className={course.status === 'published' ? 'bg-yellow-600 hover:bg-yellow-700' : ''}
                    >
                      {course.status === 'published' ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleDeleteCourse(course.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Course Modal */}
      {(showCreateModal || editingCourse) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-2xl p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">
                {editingCourse ? 'Edit Course' : 'Create New Course'}
              </h3>
              <button 
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingCourse(null);
                  resetForm();
                }} 
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={editingCourse ? handleUpdateCourse : handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Course Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Enter course title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Describe what students will learn in this course"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Course Image
                </label>
                <div className="space-y-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                  />
                  <p className="text-xs text-gray-500">
                    Upload a course thumbnail image (optional). Max size: 5MB. Supported formats: JPG, PNG, GIF.
                  </p>
                  {uploadingImage && (
                    <div className="flex items-center space-x-2 text-sm text-emerald-600">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-emerald-600"></div>
                      <span>Uploading image...</span>
                    </div>
                  )}
                  {(imagePreview || formData.thumbnail_url) && (
                    <div className="relative inline-block">
                      <img
                        src={imagePreview || formData.thumbnail_url}
                        alt="Course preview"
                        className="w-32 h-32 object-cover rounded-lg border border-gray-200"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setFormData(prev => ({ ...prev, thumbnail_url: '' }));
                          setImagePreview('');
                        }}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <XMarkIcon className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject *
                  </label>
                  <select
                    required
                    value={formData.subject_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, subject_id: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Select a subject</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.icon} {subject.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duration (Weeks)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="52"
                    value={formData.duration_weeks}
                    onChange={(e) => setFormData(prev => ({ ...prev, duration_weeks: parseInt(e.target.value) || 1 }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Difficulty Level
                  </label>
                  <select
                    value={formData.difficulty_level}
                    onChange={(e) => setFormData(prev => ({ ...prev, difficulty_level: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-6">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingCourse(null);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingCourse ? 'Update Course' : 'Create Course'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Students Modal */}
      {showStudentsModal && selectedCourse && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Enrolled Students</h2>
                  <p className="text-sm text-gray-600 mt-1">{selectedCourse.title}</p>
                </div>
                <button
                  onClick={closeStudentsModal}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
              {loadingStudents ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
                </div>
              ) : enrolledStudents.length === 0 ? (
                <div className="text-center py-12">
                  <UsersIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg">No students enrolled yet</p>
                  <p className="text-gray-400 text-sm mt-2">
                    Students will appear here once they enroll in this course
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Stats Summary */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <Card className="border-emerald-100">
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold text-gray-900">{enrolledStudents.length}</div>
                        <div className="text-sm text-gray-600">Total Students</div>
                      </CardContent>
                    </Card>
                    <Card className="border-emerald-100">
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold text-gray-900">
                          {enrolledStudents.filter(e => e.status === 'active').length}
                        </div>
                        <div className="text-sm text-gray-600">Active</div>
                      </CardContent>
                    </Card>
                    <Card className="border-emerald-100">
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold text-gray-900">
                          {Math.round(
                            enrolledStudents.reduce((sum, e) => sum + (e.progress || 0), 0) / 
                            enrolledStudents.length
                          ) || 0}%
                        </div>
                        <div className="text-sm text-gray-600">Avg. Progress</div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Students List */}
                  <div className="space-y-2">
                    {enrolledStudents.map((enrollment) => (
                      <Card key={enrollment.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4 flex-1">
                              {/* Avatar */}
                              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                                {enrollment.student.avatar_url ? (
                                  <img
                                    src={enrollment.student.avatar_url}
                                    alt={enrollment.student.full_name}
                                    className="w-12 h-12 rounded-full object-cover"
                                  />
                                ) : (
                                  <span className="text-emerald-700 font-semibold text-lg">
                                    {enrollment.student.full_name.charAt(0).toUpperCase()}
                                  </span>
                                )}
                              </div>

                              {/* Student Info */}
                              <div className="flex-1">
                                <h4 className="font-semibold text-gray-900">
                                  {enrollment.student.full_name}
                                </h4>
                                <p className="text-sm text-gray-500">{enrollment.student.email}</p>
                                <p className="text-xs text-gray-400 mt-1">
                                  Enrolled {new Date(enrollment.enrolled_at).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric'
                                  })}
                                </p>
                              </div>

                              {/* Progress */}
                              <div className="text-right">
                                <div className="flex items-center space-x-2">
                                  <div className="w-32 bg-gray-200 rounded-full h-2">
                                    <div
                                      className="bg-emerald-600 h-2 rounded-full transition-all"
                                      style={{ width: `${enrollment.progress || 0}%` }}
                                    ></div>
                                  </div>
                                  <span className="text-sm font-medium text-gray-700 w-12">
                                    {Math.round(enrollment.progress || 0)}%
                                  </span>
                                </div>
                                <span
                                  className={`inline-block mt-2 px-2 py-1 rounded-full text-xs font-medium ${
                                    enrollment.status === 'active'
                                      ? 'bg-green-100 text-green-800'
                                      : enrollment.status === 'completed'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-gray-100 text-gray-800'
                                  }`}
                                >
                                  {enrollment.status}
                                </span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="flex justify-end">
                <Button onClick={closeStudentsModal} variant="outline">
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default TeacherCourses;