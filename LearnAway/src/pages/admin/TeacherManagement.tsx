import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';
import {
  UserGroupIcon,
  AcademicCapIcon,
  BookOpenIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  XMarkIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  CheckIcon,
} from '@heroicons/react/24/outline';

const navigation = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: ChartBarIcon, current: false },
  { name: 'Teachers', href: '/admin/teachers', icon: AcademicCapIcon, current: true },
  { name: 'Students', href: '/admin/students', icon: UserGroupIcon, current: false },
  { name: 'Subjects', href: '/admin/subjects', icon: BookOpenIcon, current: false },
  { name: 'Settings', href: '/admin/settings', icon: Cog6ToothIcon, current: false },
];

interface Teacher {
  id: string;
  full_name: string;
  email: string;
  phone_number?: string;
  school_name?: string;
  location?: string;
  is_active: boolean;
  role: string;
  created_at: string;
  assigned_subjects?: Subject[];
}

interface Subject {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color: string;
}

const TeacherManagement: React.FC = () => {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teacherAssignments, setTeacherAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [showAssignSubjects, setShowAssignSubjects] = useState(false);
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [showEditTeacher, setShowEditTeacher] = useState(false);
  const [teacherToDelete, setTeacherToDelete] = useState<Teacher | null>(null);

  useEffect(() => {
    if (user) {
      loadAllData();
    }
  }, [user]);

  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchTeachers(),
      fetchSubjects(),
      loadTeacherAssignments()
    ]);
    setLoading(false);
  };

  const loadTeacherAssignments = async () => {
    const assignments = await fetchTeacherAssignments();
    setTeacherAssignments(assignments);
  };

  const getTeacherSubjects = (teacherId: string) => {
    return teacherAssignments
      .filter(assignment => assignment.teacher_id === teacherId)
      .map(assignment => assignment.subjects)
      .filter(subject => subject); // Remove null subjects
  };

  const fetchSubjects = async () => {
    try {
      const { data, error } = await supabase
        .from('subjects')
        .select('*')
        .order('name');

      if (error) {
        console.error('Error fetching subjects:', error);
        return;
      }

      setSubjects(data || []);
    } catch (error) {
      console.error('Error fetching subjects:', error);
    }
  };

  const fetchTeacherAssignments = async () => {
    try {
      const { data, error } = await supabase
        .from('teacher_subject_assignments')
        .select(`
          *,
          subjects (
            id,
            name,
            description,
            icon,
            color
          )
        `)
        .eq('is_active', true);

      if (error) {
        console.error('Error fetching teacher assignments:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching teacher assignments:', error);
      return [];
    }
  };

  const fetchTeachers = async () => {
    try {
      console.log('🔍 Starting teacher fetch...');

      // First, let's check what's in the profiles table
      const { data: allProfiles } = await supabase
        .from('profiles')
        .select('id, full_name, email, role')
        .order('created_at', { ascending: false });

      console.log('📊 All profiles in database:', allProfiles);
      console.log('👥 Profiles by role:', allProfiles?.reduce((acc, profile) => {
        acc[profile.role] = (acc[profile.role] || 0) + 1;
        return acc;
      }, {} as Record<string, number>));

      // Now fetch teachers specifically - SIMPLE QUERY THAT WORKS
      const { data: teachersData, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'teacher')
        .order('created_at', { ascending: false });

      console.log('🎯 Teacher query result:', { 
        data: teachersData, 
        error, 
        count: teachersData?.length,
        teachers: teachersData?.map(t => ({ name: t.full_name, email: t.email, role: t.role }))
      });

      if (error) {
        console.error('❌ Error fetching teachers:', error);
        toast.error(`Database error: ${error.message}`);
        return;
      }

      if (!teachersData || teachersData.length === 0) {
        console.log('⚠️ No teachers found - checking if any users exist with teacher role...');
        const teacherCount = allProfiles?.filter(p => p.role === 'teacher').length || 0;
        
        if (teacherCount > 0) {
          console.log(`🔧 Found ${teacherCount} profiles with teacher role, but teacher query returned empty`);
          toast.error('Teacher data exists but query failed - check console');
        } else {
          console.log('📝 No users with teacher role in database');
          toast('No teachers found in the system');
        }
        
        setTeachers([]);
        return;
      }

      console.log(`✅ Successfully loaded ${teachersData.length} teachers`);
      setTeachers(teachersData);
      
    } catch (error: any) {
      console.error('💥 Unexpected error:', error);
      toast.error(`Unexpected error: ${error.message || 'Unknown error'}`);
    }
  };

  const assignSubjectToTeacher = async (teacherId: string, subjectIds: string[]) => {
    try {
      // First, deactivate all current assignments for this teacher
      await supabase
        .from('teacher_subject_assignments')
        .update({ is_active: false })
        .eq('teacher_id', teacherId);

      // Then create new assignments
      if (subjectIds.length > 0) {
        const assignments = subjectIds.map(subjectId => ({
          teacher_id: teacherId,
          subject_id: subjectId,
          assigned_by: user?.id,
          is_active: true
        }));

        const { error } = await supabase
          .from('teacher_subject_assignments')
          .insert(assignments);

        if (error) {
          console.error('Error assigning subjects:', error);
          toast.error('Failed to assign subjects');
          return;
        }
      }

      toast.success('Subjects assigned successfully!');
      await loadTeacherAssignments(); // Reload assignments to update UI
      setShowAssignSubjects(false);
    } catch (error) {
      console.error('Error assigning subjects:', error);
      toast.error('Failed to assign subjects');
    }
  };

  const handleAddTeacher = async (teacherData: {
    email: string;
    full_name: string;
    phone_number?: string;
    school_name?: string;
    location?: string;
    temporary_password: string;
  }) => {
    try {
      const loadingToast = toast.loading('Creating teacher account...');

      // Check if user is authenticated and is admin
      if (!user) {
        toast.error('You must be logged in as an admin to create teachers');
        toast.dismiss(loadingToast);
        return;
      }

      console.log('Admin user creating teacher:', { userId: user.id, userEmail: user.email });

      // Store current admin session to restore it after creating teacher
      const currentSession = await supabase.auth.getSession();
      const adminSession = currentSession.data.session;
      
      if (!adminSession) {
        toast.error('No active admin session found');
        toast.dismiss(loadingToast);
        return;
      }

      console.log('Stored admin session for restoration');

      // Create teacher account using signUp (will temporarily switch sessions)
      console.log('Creating teacher with data:', { 
        email: teacherData.email, 
        fullName: teacherData.full_name 
      });

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: teacherData.email.trim().toLowerCase(),
        password: teacherData.temporary_password,
        options: {
          emailRedirectTo: undefined,
          data: {
            full_name: teacherData.full_name,
            role: 'teacher',
            is_first_login: true,
          }
        }
      });

      console.log('Auth signup result:', { 
        hasUser: !!authData.user, 
        userID: authData.user?.id,
        error: authError?.message 
      });

      if (authError) {
        console.error('Auth error:', authError);
        if (authError.message.includes('User already registered')) {
          toast.error('A user with this email already exists');
        } else {
          toast.error(`Error creating teacher: ${authError.message}`);
        }
        toast.dismiss(loadingToast);
        return;
      }

      if (!authData.user) {
        toast.error('Failed to create teacher account');
        toast.dismiss(loadingToast);
        return;
      }

      // Immediately restore admin session before doing anything else
      console.log('Restoring admin session...');
      const { error: sessionError } = await supabase.auth.setSession(adminSession);
      
      if (sessionError) {
        console.error('Failed to restore admin session:', sessionError);
        toast.error('Session restoration failed - please refresh and try again');
        toast.dismiss(loadingToast);
        return;
      }

      console.log('Admin session restored successfully');

      // Now update the teacher profile with additional details
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: teacherData.full_name,
          phone_number: teacherData.phone_number || null,
          school_name: teacherData.school_name || null,
          location: teacherData.location || null,
          role: 'teacher',
          is_active: true,
          is_first_login: true,
          temporary_password: teacherData.temporary_password,
        })
        .eq('id', authData.user.id);

      if (profileError) {
        console.error('Profile error:', profileError);
        toast.error(`Error updating teacher profile: ${profileError.message}`);
        toast.dismiss(loadingToast);
        return;
      }

      toast.dismiss(loadingToast);
      toast.success(`Teacher ${teacherData.full_name} created successfully!`);
      
      setShowAddTeacher(false);
      await loadAllData(); // Refresh data
      
    } catch (error: any) {
      console.error('Error creating teacher:', error);
      toast.error('An unexpected error occurred');
    }
  };

  const handleEditTeacher = async (teacherId: string, updates: Partial<Teacher>) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: updates.full_name,
          phone_number: updates.phone_number,
          school_name: updates.school_name,
          location: updates.location,
          is_active: updates.is_active
        })
        .eq('id', teacherId);

      if (error) {
        console.error('Error updating teacher:', error);
        toast.error('Failed to update teacher');
        return;
      }

      toast.success('Teacher updated successfully!');
      setShowEditTeacher(false);
      await fetchTeachers(); // Refresh teachers
    } catch (error) {
      console.error('Error updating teacher:', error);
      toast.error('Failed to update teacher');
    }
  };

  const handleDeleteTeacher = async (teacherId: string) => {
    try {
      // First deactivate all subject assignments
      await supabase
        .from('teacher_subject_assignments')
        .update({ is_active: false })
        .eq('teacher_id', teacherId);

      // Then deactivate the teacher profile
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: false })
        .eq('id', teacherId);

      if (error) {
        console.error('Error deleting teacher:', error);
        toast.error('Failed to delete teacher');
        return;
      }

      toast.success('Teacher deactivated successfully!');
      setTeacherToDelete(null);
      await loadAllData(); // Refresh data
    } catch (error) {
      console.error('Error deleting teacher:', error);
      toast.error('Failed to delete teacher');
    }
  };

  return (
    <DashboardLayout 
      sidebarLinks={navigation} 
      title="Teacher Management"
    >
      <div className="p-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-4 lg:mb-0">
              <h1 className="text-3xl font-bold text-gray-900">Teacher Management</h1>
              <p className="text-gray-600 mt-2">Manage teacher accounts and subject assignments</p>
            </div>
            <Button 
              onClick={() => setShowAddTeacher(true)}
              className="w-full lg:w-auto bg-emerald-600 hover:bg-emerald-700"
            >
              <PlusIcon className="w-5 h-5 mr-2" />
              Add Teacher
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500 mx-auto"></div>
                <p className="text-gray-500 mt-4">Loading teachers...</p>
              </div>
            ) : teachers.length === 0 ? (
              <div className="text-center py-12">
                <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No teachers found</h3>
                <p className="text-gray-500">Check your database for teachers with role='teacher'</p>
              </div>
            ) : (
              <div className="space-y-4">
                {teachers.map((teacher) => {
                  const assignedSubjects = getTeacherSubjects(teacher.id);
                  
                  return (
                    <div key={teacher.id} className="border rounded-lg p-6">
                      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-4 mb-4">
                            <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                              <span className="font-medium text-emerald-700">
                                {teacher.full_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                              </span>
                            </div>
                            <div>
                              <h3 className="text-lg font-medium text-gray-900">{teacher.full_name}</h3>
                              <p className="text-gray-500">{teacher.email}</p>
                            </div>
                          </div>
                          
                          {/* Assigned Subjects Display */}
                          <div className="mb-4">
                            <p className="text-sm font-semibold text-gray-700 mb-3">Assigned Subjects:</p>
                            {assignedSubjects.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {assignedSubjects.map((subject) => (
                                  <span
                                    key={subject.id}
                                    className="inline-flex items-center px-3 py-2 rounded-lg text-sm font-medium text-white shadow-sm"
                                    style={{ backgroundColor: subject.color }}
                                  >
                                    <span className="mr-2">{subject.icon}</span>
                                    {subject.name}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <div className="flex items-center p-3 bg-gray-50 rounded-lg">
                                <span className="text-gray-400 text-sm">No subjects assigned yet</span>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex flex-col items-end space-y-3 mt-4 lg:mt-0 lg:ml-6">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                            teacher.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {teacher.is_active ? 'Active' : 'Inactive'}
                          </span>
                          
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedTeacher(teacher);
                                setShowAssignSubjects(true);
                              }}
                              className="text-emerald-600 border-emerald-600 hover:bg-emerald-50"
                            >
                              {assignedSubjects.length > 0 ? 'Edit Subjects' : 'Assign Subjects'}
                            </Button>
                            
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedTeacher(teacher);
                                setShowEditTeacher(true);
                              }}
                              className="text-blue-600 border-blue-600 hover:bg-blue-50"
                            >
                              <PencilIcon className="w-4 h-4" />
                            </Button>
                            
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setTeacherToDelete(teacher)}
                              className="text-red-600 border-red-600 hover:bg-red-50"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Teacher Modal */}
      {showAddTeacher && (
        <AddTeacherModal
          onAdd={handleAddTeacher}
          onClose={() => setShowAddTeacher(false)}
        />
      )}

      {/* Edit Teacher Modal */}
      {showEditTeacher && selectedTeacher && (
        <EditTeacherModal
          teacher={selectedTeacher}
          onEdit={handleEditTeacher}
          onClose={() => {
            setShowEditTeacher(false);
            setSelectedTeacher(null);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {teacherToDelete && (
        <DeleteConfirmationModal
          teacher={teacherToDelete}
          onConfirm={() => handleDeleteTeacher(teacherToDelete.id)}
          onCancel={() => setTeacherToDelete(null)}
        />
      )}

      {/* Assign Subjects Modal */}
      {showAssignSubjects && selectedTeacher && (
        <AssignSubjectsModal
          teacher={selectedTeacher}
          subjects={subjects}
          teacherAssignments={teacherAssignments}
          onAssign={assignSubjectToTeacher}
          onClose={() => {
            setShowAssignSubjects(false);
            setSelectedTeacher(null);
          }}
        />
      )}
    </DashboardLayout>
  );
};

// Assign Subjects Modal Component
interface AssignSubjectsModalProps {
  teacher: Teacher;
  subjects: Subject[];
  teacherAssignments: any[];
  onAssign: (teacherId: string, subjectIds: string[]) => void;
  onClose: () => void;
}

const AssignSubjectsModal: React.FC<AssignSubjectsModalProps> = ({
  teacher,
  subjects,
  teacherAssignments,
  onAssign,
  onClose
}) => {
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  useEffect(() => {
    // Pre-select currently assigned subjects
    const currentAssignments = teacherAssignments
      .filter(assignment => assignment.teacher_id === teacher.id)
      .map(assignment => assignment.subject_id);
    setSelectedSubjects(currentAssignments);
  }, [teacher, teacherAssignments]);

  const handleSubjectToggle = (subjectId: string) => {
    setSelectedSubjects(prev => 
      prev.includes(subjectId)
        ? prev.filter(id => id !== subjectId)
        : [...prev, subjectId]
    );
  };

  const handleAssign = () => {
    onAssign(teacher.id, selectedSubjects);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl p-6 max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-gray-900">
            Assign Subjects to {teacher.full_name}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="mb-6">
          <p className="text-gray-600 mb-4">
            Select the subjects you want to assign to this teacher:
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {subjects.map((subject) => (
              <label
                key={subject.id}
                className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                  selectedSubjects.includes(subject.id)
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedSubjects.includes(subject.id)}
                  onChange={() => handleSubjectToggle(subject.id)}
                  className="sr-only"
                />
                <div className="flex items-center space-x-3">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-semibold"
                    style={{ backgroundColor: subject.color }}
                  >
                    {subject.icon}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{subject.name}</p>
                    {subject.description && (
                      <p className="text-sm text-gray-500">{subject.description}</p>
                    )}
                  </div>
                </div>
                {selectedSubjects.includes(subject.id) && (
                  <CheckIcon className="w-5 h-5 text-emerald-600 ml-auto" />
                )}
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end space-x-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleAssign}>
            Assign Subjects ({selectedSubjects.length})
          </Button>
        </div>
      </div>
    </div>
  );
};

// Add Teacher Modal Component
interface AddTeacherModalProps {
  onAdd: (teacherData: {
    email: string;
    full_name: string;
    phone_number?: string;
    school_name?: string;
    location?: string;
    temporary_password: string;
  }) => void;
  onClose: () => void;
}

const AddTeacherModal: React.FC<AddTeacherModalProps> = ({ onAdd, onClose }) => {
  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    phone_number: '',
    school_name: '',
    location: '',
    temporary_password: '',
  });

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let password = '';
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData(prev => ({ ...prev, temporary_password: password }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.full_name || !formData.temporary_password) {
      toast.error('Please fill in all required fields');
      return;
    }
    onAdd(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl p-6 max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-gray-900">Add New Teacher</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.full_name}
                onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={formData.phone_number}
                onChange={(e) => setFormData(prev => ({ ...prev, phone_number: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                School Name
              </label>
              <input
                type="text"
                value={formData.school_name}
                onChange={(e) => setFormData(prev => ({ ...prev, school_name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Temporary Password *
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  required
                  value={formData.temporary_password}
                  onChange={(e) => setFormData(prev => ({ ...prev, temporary_password: e.target.value }))}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <Button type="button" variant="outline" onClick={generatePassword}>
                  Generate
                </Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-6">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              Add Teacher
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit Teacher Modal Component
interface EditTeacherModalProps {
  teacher: Teacher;
  onEdit: (teacherId: string, updates: Partial<Teacher>) => void;
  onClose: () => void;
}

const EditTeacherModal: React.FC<EditTeacherModalProps> = ({ teacher, onEdit, onClose }) => {
  const [formData, setFormData] = useState({
    full_name: teacher.full_name,
    phone_number: (teacher as any).phone_number || '',
    school_name: (teacher as any).school_name || '',
    location: (teacher as any).location || '',
    is_active: teacher.is_active,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onEdit(teacher.id, formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-gray-900">Edit Teacher</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={formData.full_name}
                onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={formData.phone_number}
                onChange={(e) => setFormData(prev => ({ ...prev, phone_number: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                School Name
              </label>
              <input
                type="text"
                value={formData.school_name}
                onChange={(e) => setFormData(prev => ({ ...prev, school_name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="ml-2 text-sm font-medium text-gray-700">Active</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-6">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              Update Teacher
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Delete Confirmation Modal Component
interface DeleteConfirmationModalProps {
  teacher: Teacher;
  onConfirm: () => void;
  onCancel: () => void;
}

const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({ teacher, onConfirm, onCancel }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-md p-6">
        <div className="flex items-center justify-center mb-4">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
            <TrashIcon className="w-6 h-6 text-red-600" />
          </div>
        </div>

        <h3 className="text-lg font-medium text-gray-900 text-center mb-2">
          Deactivate Teacher
        </h3>

        <p className="text-sm text-gray-600 text-center mb-6">
          Are you sure you want to deactivate <span className="font-medium">{teacher.full_name}</span>? 
          This will also deactivate all their subject assignments. This action can be undone by editing the teacher.
        </p>

        <div className="flex justify-end space-x-3">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button 
            onClick={onConfirm}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            Deactivate
          </Button>
        </div>
      </div>
    </div>
  );
};

export default TeacherManagement;
