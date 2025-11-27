import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { teacherSidebarLinks } from '@/lib/navigation';
import toast from 'react-hot-toast';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  ArrowLeftIcon,
  PlayIcon,
  DocumentIcon,
  VideoCameraIcon,
  SpeakerWaveIcon,
  XMarkIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  BookOpenIcon,
} from '@heroicons/react/24/outline';

interface Course {
  id: string;
  title: string;
  description: string;
  grade_level?: string;
  subject: {
    name: string;
    icon: string;
    color: string;
  } | {
    name: string;
    icon: string;
    color: string;
  }[];
  status: string;
  enrollment_count: number;
}

interface Lesson {
  id: string;
  title: string;
  description: string;
  content: string;
  video_url: string | null;
  audio_url: string | null;
  document_url: string | null;
  order_index: number;
  duration_minutes: number;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
}

interface Quiz {
  id: string;
  title: string;
  description: string;
  instructions: string;
  time_limit_minutes: number;
  passing_score: number;
  max_attempts: number;
  shuffle_questions: boolean;
  show_correct_answers: boolean;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  questions_count?: number;
}

interface LessonFormData {
  title: string;
  description: string;
  content: string;
  video_url: string;
  audio_url: string;
  document_url: string;
  duration_minutes: number;
  status: 'draft' | 'published';
}

interface QuizFormData {
  title: string;
  description: string;
  instructions: string;
  time_limit_minutes: number;
  passing_score: number;
  max_attempts: number;
  shuffle_questions: boolean;
  show_correct_answers: boolean;
  status: 'draft' | 'published';
}

const CourseDetail: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'lessons' | 'quizzes'>('lessons');
  const [showLessonModal, setShowLessonModal] = useState(false);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  
  const [formData, setFormData] = useState<LessonFormData>({
    title: '',
    description: '',
    content: '',
    video_url: '',
    audio_url: '',
    document_url: '',
    duration_minutes: 30,
    status: 'draft',
  });

  const [quizFormData, setQuizFormData] = useState<QuizFormData>({
    title: '',
    description: '',
    instructions: '',
    time_limit_minutes: 30,
    passing_score: 70,
    max_attempts: 3,
    shuffle_questions: true,
    show_correct_answers: true,
    status: 'draft',
  });

  useEffect(() => {
    if (courseId && user) {
      loadCourseData();
    }
  }, [courseId, user]);

  const loadCourseData = async () => {
    if (!courseId) return;
    
    try {
      setLoading(true);
      await Promise.all([loadCourse(), loadLessons(), loadQuizzes()]);
    } catch (error) {
      console.error('Error loading course data:', error);
      toast.error('Failed to load course data');
    } finally {
      setLoading(false);
    }
  };

  const loadCourse = async () => {
    if (!courseId) return;

    const { data, error } = await supabase
      .from('courses')
      .select(`
        id,
        title,
        description,
        grade_level,
        status,
        enrollment_count,
        subject:subjects (
          name,
          icon,
          color
        )
      `)
      .eq('id', courseId)
      .eq('teacher_id', user?.id)
      .single();

    if (error) {
      console.error('Error fetching course:', error);
      if (error.code === 'PGRST116') {
        toast.error('Course not found or access denied');
        navigate('/teacher/courses');
        return;
      }
      throw error;
    }

    // Handle subject as array or object
    const normalizedData = {
      ...data,
      subject: Array.isArray(data.subject) ? data.subject[0] : data.subject
    };
    setCourse(normalizedData);
  };

  const loadLessons = async () => {
    if (!courseId) return;

    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .eq('course_id', courseId)
      .order('order_index', { ascending: true });

    if (error) {
      console.error('Error fetching lessons:', error);
      throw error;
    }

    setLessons(data || []);
  };

  const loadQuizzes = async () => {
    if (!courseId) return;

    const { data, error } = await supabase
      .from('quizzes')
      .select(`
        *,
        questions:quiz_questions (count)
      `)
      .eq('course_id', courseId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching quizzes:', error);
      throw error;
    }

    // Transform the data to include question counts
    const quizzesWithCounts = (data || []).map((quiz: any) => ({
      ...quiz,
      questions_count: Array.isArray(quiz.questions) ? quiz.questions[0]?.count || 0 : 0,
    }));

    setQuizzes(quizzesWithCounts);
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;

    try {
      // Get the next order index
      const nextOrderIndex = lessons.length > 0 
        ? Math.max(...lessons.map(l => l.order_index)) + 1 
        : 1;

      const { data, error } = await supabase
        .from('lessons')
        .insert({
          ...formData,
          course_id: courseId,
          order_index: nextOrderIndex,
          video_url: formData.video_url || null,
          audio_url: formData.audio_url || null,
          document_url: formData.document_url || null,
        })
        .select()
        .single();

      if (error) throw error;

      setLessons(prev => [...prev, data]);
      setShowLessonModal(false);
      resetForm();
      toast.success('Lesson created successfully!');
    } catch (error: any) {
      console.error('Error creating lesson:', error);
      toast.error('Failed to create lesson: ' + error.message);
    }
  };

  const handleUpdateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLesson) return;

    try {
      const { data, error } = await supabase
        .from('lessons')
        .update({
          ...formData,
          video_url: formData.video_url || null,
          audio_url: formData.audio_url || null,
          document_url: formData.document_url || null,
        })
        .eq('id', editingLesson.id)
        .select()
        .single();

      if (error) throw error;

      setLessons(prev => 
        prev.map(lesson => 
          lesson.id === editingLesson.id ? data : lesson
        )
      );
      setEditingLesson(null);
      resetForm();
      toast.success('Lesson updated successfully!');
    } catch (error: any) {
      console.error('Error updating lesson:', error);
      toast.error('Failed to update lesson: ' + error.message);
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!confirm('Are you sure you want to delete this lesson?')) return;

    try {
      const { error } = await supabase
        .from('lessons')
        .delete()
        .eq('id', lessonId);

      if (error) throw error;

      setLessons(prev => prev.filter(lesson => lesson.id !== lessonId));
      toast.success('Lesson deleted successfully!');
    } catch (error: any) {
      console.error('Error deleting lesson:', error);
      toast.error('Failed to delete lesson: ' + error.message);
    }
  };

  const handleReorderLesson = async (lessonId: string, direction: 'up' | 'down') => {
    const currentLesson = lessons.find(l => l.id === lessonId);
    if (!currentLesson) return;

    const currentIndex = currentLesson.order_index;
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    
    const targetLesson = lessons.find(l => l.order_index === targetIndex);
    if (!targetLesson) return;

    try {
      // Swap order indices
      const updates = [
        { id: currentLesson.id, order_index: targetIndex },
        { id: targetLesson.id, order_index: currentIndex }
      ];

      for (const update of updates) {
        const { error } = await supabase
          .from('lessons')
          .update({ order_index: update.order_index })
          .eq('id', update.id);
        
        if (error) throw error;
      }

      // Update local state
      setLessons(prev => 
        prev.map(lesson => {
          if (lesson.id === currentLesson.id) {
            return { ...lesson, order_index: targetIndex };
          } else if (lesson.id === targetLesson.id) {
            return { ...lesson, order_index: currentIndex };
          }
          return lesson;
        }).sort((a, b) => a.order_index - b.order_index)
      );

      toast.success('Lesson order updated!');
    } catch (error: any) {
      console.error('Error reordering lesson:', error);
      toast.error('Failed to reorder lesson');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      content: '',
      video_url: '',
      audio_url: '',
      document_url: '',
      duration_minutes: 30,
      status: 'draft',
    });
  };

  const openEditModal = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setFormData({
      title: lesson.title,
      description: lesson.description,
      content: lesson.content,
      video_url: lesson.video_url || '',
      audio_url: lesson.audio_url || '',
      document_url: lesson.document_url || '',
      duration_minutes: lesson.duration_minutes,
      status: lesson.status as 'draft' | 'published',
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full text-xs font-medium">Published</span>;
      case 'draft':
        return <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">Draft</span>;
      default:
        return null;
    }
  };

  const getLessonTypeIcons = (lesson: Lesson) => {
    const icons = [];
    if (lesson.video_url) icons.push(<VideoCameraIcon key="video" className="h-4 w-4 text-blue-500" />);
    if (lesson.audio_url) icons.push(<SpeakerWaveIcon key="audio" className="h-4 w-4 text-green-500" />);
    if (lesson.document_url) icons.push(<DocumentIcon key="doc" className="h-4 w-4 text-orange-500" />);
    if (lesson.content) icons.push(<BookOpenIcon key="text" className="h-4 w-4 text-purple-500" />);
    return icons;
  };

  if (loading) {
    return (
      <DashboardLayout sidebarLinks={teacherSidebarLinks} title="Course Details">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded-lg w-1/3"></div>
          <div className="h-64 bg-gray-200 rounded-lg"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!course) {
    return (
      <DashboardLayout sidebarLinks={teacherSidebarLinks} title="Course Not Found">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Course not found</h2>
          <Button onClick={() => navigate('/teacher/courses')}>
            Back to Courses
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout sidebarLinks={teacherSidebarLinks} title={course.title}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Button 
            variant="outline" 
            onClick={() => navigate('/teacher/courses')}
            className="flex items-center"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back to Courses
          </Button>
        </div>

        {/* Course Info */}
        <Card className="border-emerald-100">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-4">
                <div 
                  className="w-16 h-16 rounded-lg flex items-center justify-center text-2xl"
                  style={{ backgroundColor: course.subject.color + '20' }}
                >
                  {course.subject.icon}
                </div>
                <div>
                  <CardTitle className="text-2xl">{course.title}</CardTitle>
                  <CardDescription className="text-lg mt-2">
                    {course.description}
                  </CardDescription>
                  <div className="flex items-center space-x-4 mt-4 text-sm text-gray-600">
                    <span>{course.subject.name}</span>
                    <span>{course.enrollment_count} students enrolled</span>
                    {getStatusBadge(course.status)}
                  </div>
                </div>
              </div>
              <div className="flex flex-col space-y-2">
                <Button onClick={() => setShowLessonModal(true)}>
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Add Lesson
                </Button>
                {lessons.length === 0 && (
                  <div className="text-xs text-gray-500 max-w-40 text-center">
                    👆 Click here to add your first lesson to this course
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Lessons */}
        <Card className="border-emerald-100">
          <CardHeader>
            <CardTitle>Course Lessons ({lessons.length})</CardTitle>
            <CardDescription>
              Manage your course content and learning materials
            </CardDescription>
          </CardHeader>
          <CardContent>
            {lessons.length === 0 ? (
              <div className="text-center py-12">
                <BookOpenIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No lessons yet</h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  Create your first lesson to start building your course content. You can add text content, 
                  videos, audio files, and documents to make engaging lessons.
                </p>
                <Button onClick={() => setShowLessonModal(true)}>
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Create First Lesson
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {lessons.map((lesson, index) => (
                  <Card key={lesson.id} className="border border-gray-200 hover:border-emerald-200 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3">
                            <span className="flex-shrink-0 w-8 h-8 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center text-sm font-medium">
                              {lesson.order_index}
                            </span>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-lg font-medium text-gray-900 truncate">
                                {lesson.title}
                              </h4>
                              {lesson.description && (
                                <p className="text-sm text-gray-600 truncate">
                                  {lesson.description}
                                </p>
                              )}
                              <div className="flex items-center space-x-4 mt-2">
                                <span className="text-xs text-gray-500">
                                  {lesson.duration_minutes} min
                                </span>
                                <div className="flex items-center space-x-1">
                                  {getLessonTypeIcons(lesson)}
                                </div>
                                {getStatusBadge(lesson.status)}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReorderLesson(lesson.id, 'up')}
                            disabled={index === 0}
                          >
                            <ArrowUpIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReorderLesson(lesson.id, 'down')}
                            disabled={index === lessons.length - 1}
                          >
                            <ArrowDownIcon className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openEditModal(lesson)}>
                            <PencilIcon className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleDeleteLesson(lesson.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      {(showLessonModal || editingLesson) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-4xl p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">
                {editingLesson ? 'Edit Lesson' : 'Create New Lesson'}
              </h3>
              <button 
                onClick={() => {
                  setShowLessonModal(false);
                  setEditingLesson(null);
                  resetForm();
                }} 
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={editingLesson ? handleUpdateLesson : handleCreateLesson} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lesson Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => {
                      const value = e.target.value;
                      setFormData(prev => ({ ...prev, title: value }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="Enter lesson title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={formData.duration_minutes}
                    onChange={(e) => {
                      const value = parseInt(e.target.value) || 30;
                      setFormData(prev => ({ ...prev, duration_minutes: value }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => {
                    const value = e.target.value;
                    setFormData(prev => ({ ...prev, description: value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Brief description of the lesson"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Lesson Content
                </label>
                <textarea
                  rows={8}
                  value={formData.content}
                  onChange={(e) => {
                    const value = e.target.value;
                    setFormData(prev => ({ ...prev, content: value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Write your lesson content here. You can include text, explanations, examples, etc."
                />
              </div>

              <div className="space-y-4">
                <h4 className="text-lg font-medium text-gray-900">Media Resources</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <VideoCameraIcon className="h-4 w-4 inline mr-1" />
                      Video URL
                    </label>
                    <input
                      type="url"
                      value={formData.video_url}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFormData(prev => ({ ...prev, video_url: value }));
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="https://youtube.com/watch?v=..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <SpeakerWaveIcon className="h-4 w-4 inline mr-1" />
                      Audio URL
                    </label>
                    <input
                      type="url"
                      value={formData.audio_url}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFormData(prev => ({ ...prev, audio_url: value }));
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="https://example.com/audio.mp3"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <DocumentIcon className="h-4 w-4 inline mr-1" />
                      Document URL
                    </label>
                    <input
                      type="url"
                      value={formData.document_url}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFormData(prev => ({ ...prev, document_url: value }));
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="https://example.com/document.pdf"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => {
                    const value = e.target.value as 'draft' | 'published';
                    setFormData(prev => ({ ...prev, status: value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-6">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setShowLessonModal(false);
                    setEditingLesson(null);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingLesson ? 'Update Lesson' : 'Create Lesson'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default CourseDetail;
