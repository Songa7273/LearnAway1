import React, { useState, useEffect } from 'react';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  BookOpenIcon,
  AcademicCapIcon,
  ChartBarIcon,
  UserGroupIcon,
  Cog6ToothIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';

const adminSidebarLinks = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: ChartBarIcon },
  { name: 'Teachers', href: '/admin/teachers', icon: AcademicCapIcon },
  { name: 'Students', href: '/admin/students', icon: UserGroupIcon },
  { name: 'Subjects', href: '/admin/subjects', icon: BookOpenIcon },
  { name: 'Settings', href: '/admin/settings', icon: Cog6ToothIcon },
];

interface Subject {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  created_at: string;
  updated_at: string;
  teacher_count?: number;
  course_count?: number;
}

const PREDEFINED_COLORS = [
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#8b5cf6', // Purple
  '#f59e0b', // Amber
  '#ef4444', // Red
  '#06b6d4', // Cyan
  '#6366f1', // Indigo
  '#84cc16', // Lime
  '#f97316', // Orange
  '#ec4899', // Pink
];

const PREDEFINED_ICONS = [
  '🔢', '🔬', '📚', '🇫🇷', '📜', '🌍', '💻', '🎯', 
  '🎨', '🎵', '⚽', '🧪', '📐', '🌱', '🏛️', '📊'
];

const SubjectManagement: React.FC = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectForm, setSubjectForm] = useState({
    name: '',
    description: '',
    icon: '📚',
    color: '#10b981',
  });

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('Fetching subjects...');
      
      // Simple query first - just get subjects
      const { data: subjectsData, error: subjectsError } = await supabase
        .from('subjects')
        .select('*')
        .order('name', { ascending: true });

      if (subjectsError) {
        console.error('Error fetching subjects:', subjectsError);
        throw subjectsError;
      }

      console.log('Subjects fetched successfully:', subjectsData?.length || 0);

      // Initialize subjects with zero counts
      let subjectsWithCounts = subjectsData?.map(subject => ({
        ...subject,
        teacher_count: 0,
        course_count: 0,
      })) || [];

      // Try to get teacher assignment counts (if table exists and has proper permissions)
      try {
        const { data: assignments } = await supabase
          .from('teacher_subject_assignments')
          .select('subject_id')
          .eq('is_active', true);

        if (assignments) {
          const assignmentCounts = assignments.reduce((acc, assignment) => {
            acc[assignment.subject_id] = (acc[assignment.subject_id] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);

          subjectsWithCounts = subjectsWithCounts.map(subject => ({
            ...subject,
            teacher_count: assignmentCounts[subject.id] || 0,
          }));
        }
      } catch (assignmentError) {
        console.warn('Could not fetch teacher assignments:', assignmentError);
        // Continue without assignment counts
      }

      // Try to get course counts
      try {
        const { data: courses } = await supabase
          .from('courses')
          .select('subject_id');

        if (courses) {
          const courseCounts = courses.reduce((acc, course) => {
            acc[course.subject_id] = (acc[course.subject_id] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);

          subjectsWithCounts = subjectsWithCounts.map(subject => ({
            ...subject,
            course_count: courseCounts[subject.id] || 0,
          }));
        }
      } catch (courseError) {
        console.warn('Could not fetch course counts:', courseError);
        // Continue without course counts
      }

      setSubjects(subjectsWithCounts);
    } catch (error) {
      console.error('Error fetching subjects:', error);
      setError('Failed to load subjects. Please check your permissions.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!subjectForm.name.trim()) {
      toast.error('Subject name is required');
      return;
    }

    // Check for duplicate names (case insensitive)
    const existingSubject = subjects.find(s => 
      s.name.toLowerCase() === subjectForm.name.trim().toLowerCase() && 
      (!editingSubject || s.id !== editingSubject.id)
    );

    if (existingSubject) {
      toast.error(`A subject named "${subjectForm.name}" already exists. Please choose a different name.`);
      return;
    }

    try {
      setLoading(true);
      
      if (editingSubject) {
        // Update existing subject
        const { error } = await supabase
          .from('subjects')
          .update({
            name: subjectForm.name.trim(),
            description: subjectForm.description.trim() || null,
            icon: subjectForm.icon,
            color: subjectForm.color,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingSubject.id);

        if (error) {
          console.error('Update error:', error);
          if (error.code === '23505') {
            throw new Error('A subject with this name already exists');
          }
          throw error;
        }
      } else {
        // Create new subject
        const { error } = await supabase
          .from('subjects')
          .insert({
            name: subjectForm.name.trim(),
            description: subjectForm.description.trim() || null,
            icon: subjectForm.icon,
            color: subjectForm.color,
          });

        if (error) {
          console.error('Insert error:', error);
          if (error.code === '23505') {
            throw new Error('A subject with this name already exists');
          }
          throw error;
        }
      }

      // Reset form and close modal
      setSubjectForm({
        name: '',
        description: '',
        icon: '📚',
        color: '#10b981',
      });
      setShowAddModal(false);
      setEditingSubject(null);
      
      // Refresh subjects list
      await fetchSubjects();
      
      toast.success(`Subject ${editingSubject ? 'updated' : 'created'} successfully!`);
      
    } catch (error: any) {
      console.error('Error saving subject:', error);
      toast.error('Error saving subject: ' + (error.message || 'Unknown error occurred'));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (subject: Subject) => {
    setSubjectForm({
      name: subject.name,
      description: subject.description,
      icon: subject.icon,
      color: subject.color,
    });
    setEditingSubject(subject);
    setShowAddModal(true);
  };

  const handleDelete = async (subject: Subject) => {
    if (!confirm(`Are you sure you want to delete "${subject.name}"? This will affect all associated teachers and courses.`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('subjects')
        .delete()
        .eq('id', subject.id);

      if (error) throw error;

      await fetchSubjects();
    } catch (error: any) {
      console.error('Error deleting subject:', error);
      toast.error('Error deleting subject: ' + error.message);
    }
  };

  const resetForm = () => {
    setSubjectForm({
      name: '',
      description: '',
      icon: '📚',
      color: '#10b981',
    });
    setEditingSubject(null);
    setShowAddModal(false);
  };

  const SubjectManagementContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-64">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-emerald-500"></div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Subject Management</h2>
            <p className="text-gray-600">Manage subjects and assign them to teachers</p>
          </div>
          <Button onClick={() => setShowAddModal(true)} className="w-full sm:w-auto">
            <PlusIcon className="w-4 h-4 mr-2" />
            Add Subject
          </Button>
        </div>

        {/* Subjects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.map((subject) => (
            <Card key={subject.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between space-y-3 sm:space-y-0">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-12 h-12 rounded-lg flex items-center justify-center text-white text-xl flex-shrink-0"
                      style={{ backgroundColor: subject.color }}
                    >
                      {subject.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <CardTitle className="text-lg font-semibold truncate">{subject.name}</CardTitle>
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">{subject.description}</p>
                    </div>
                  </div>
                  <div className="flex space-x-2 sm:space-x-1 self-end sm:self-start">
                    <button 
                      onClick={() => handleEdit(subject)}
                      className="p-2 sm:p-1 text-gray-400 hover:text-emerald-600 transition-colors border border-gray-200 sm:border-none rounded-lg sm:rounded-none hover:bg-emerald-50 sm:hover:bg-transparent"
                    >
                      <PencilIcon className="h-4 w-4" />
                    </button>
                    <button 
                      onClick={() => handleDelete(subject)}
                      className="p-2 sm:p-1 text-gray-400 hover:text-red-600 transition-colors border border-gray-200 sm:border-none rounded-lg sm:rounded-none hover:bg-red-50 sm:hover:bg-transparent"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-emerald-600">
                      {subject.teacher_count || 0}
                    </div>
                    <div className="text-xs text-gray-500">Teachers</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-blue-600">
                      {subject.course_count || 0}
                    </div>
                    <div className="text-xs text-gray-500">Courses</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Empty State */}
        {subjects.length === 0 && !loading && (
          <Card>
            <CardContent className="text-center py-12">
              <BookOpenIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No subjects found</h3>
              <p className="text-gray-500 mb-4">Get started by adding your first subject.</p>
              <Button onClick={() => setShowAddModal(true)}>
                <PlusIcon className="w-4 h-4 mr-2" />
                Add Subject
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  return (
    <>
      <DashboardLayout sidebarLinks={adminSidebarLinks} title="Subject Management">
        <SubjectManagementContent />
      </DashboardLayout>

      {/* Add/Edit Subject Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-lg mx-4 p-4 lg:p-6 max-h-[95vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 lg:mb-6">
              <h3 className="text-lg font-medium text-gray-900">
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </h3>
              <button
                onClick={resetForm}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subject Name *
                </label>
                <input
                  type="text"
                  required
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="e.g., Mathematics"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={subjectForm.description}
                  onChange={(e) => setSubjectForm({ ...subjectForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500 resize-none"
                  placeholder="Brief description of the subject..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Icon
                </label>
                <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
                  {PREDEFINED_ICONS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setSubjectForm({ ...subjectForm, icon })}
                      className={`p-2 rounded-lg border text-lg hover:bg-gray-50 transition-colors ${
                        subjectForm.icon === icon 
                          ? 'border-emerald-500 bg-emerald-50' 
                          : 'border-gray-300'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={subjectForm.icon}
                  onChange={(e) => setSubjectForm({ ...subjectForm, icon: e.target.value })}
                  className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Or enter custom icon/emoji"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Color
                </label>
                <div className="grid grid-cols-5 gap-2 mb-3">
                  {PREDEFINED_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSubjectForm({ ...subjectForm, color })}
                      className={`w-10 h-10 sm:w-8 sm:h-8 rounded-full border-2 transition-all ${
                        subjectForm.color === color 
                          ? 'border-gray-600 scale-110' 
                          : 'border-gray-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <input
                  type="color"
                  value={subjectForm.color}
                  onChange={(e) => setSubjectForm({ ...subjectForm, color: e.target.value })}
                  className="w-full h-10 border border-gray-300 rounded-lg cursor-pointer"
                />
              </div>

              {/* Preview */}
              <div className="border-t pt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Preview
                </label>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div 
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-white flex-shrink-0"
                    style={{ backgroundColor: subjectForm.color }}
                  >
                    {subjectForm.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{subjectForm.name || 'Subject Name'}</div>
                    <div className="text-sm text-gray-600 line-clamp-2">
                      {subjectForm.description || 'Subject description'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  className="w-full sm:flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="w-full sm:flex-1"
                >
                  {editingSubject ? 'Update Subject' : 'Add Subject'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default SubjectManagement;