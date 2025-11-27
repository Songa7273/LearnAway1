import React, { useState, useEffect } from 'react';
import { 
  PlusIcon, 
  PencilIcon, 
  TrashIcon,
  MagnifyingGlassIcon,
  UsersIcon,
  Cog6ToothIcon,
  UserGroupIcon,
  AcademicCapIcon,
  BookOpenIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { supabase } from '@/lib/supabase';

interface Teacher {
  id: string;
  email: string;
  full_name: string;
  phone_number?: string;
  location?: string;
  is_active: boolean;
  created_at: string;
  subjects?: Array<{
    id: string;
    name: string;
    color: string;
  }>;
}

const adminSidebarLinks = [
  { name: 'Dashboard', href: '/dashboard', icon: ChartBarIcon },
  { name: 'Students', href: '/admin/students', icon: UserGroupIcon },
  { name: 'Teachers', href: '/admin/teachers', icon: UsersIcon },
  { name: 'Subjects', href: '/admin/subjects', icon: BookOpenIcon },
  { name: 'Courses', href: '/admin/courses', icon: AcademicCapIcon },
  { name: 'Settings', href: '/admin/settings', icon: Cog6ToothIcon },
];

const TeacherManagementPage: React.FC = () => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTeacher, setNewTeacher] = useState({
    email: '',
    fullName: '',
    phoneNumber: '',
    location: '',
    temporaryPassword: '',
  });

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          email,
          full_name,
          phone_number,
          location,
          is_active,
          created_at,
          teacher_subject_assignments (
            subject:subjects (
              id,
              name,
              color
            )
          )
        `)
        .eq('role', 'teacher')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform the data to flatten subjects
      const transformedTeachers = data.map(teacher => ({
        ...teacher,
        subjects: teacher.teacher_subject_assignments?.map(assignment => 
          Array.isArray(assignment.subject) ? assignment.subject[0] : assignment.subject
        ).filter(Boolean) || []
      }));

      setTeachers(transformedTeachers);
    } catch (error) {
      console.error('Error fetching teachers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Create the teacher account in Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: newTeacher.email,
        password: newTeacher.temporaryPassword,
        email_confirm: true,
        user_metadata: {
          full_name: newTeacher.fullName,
          role: 'teacher'
        }
      });

      if (authError) throw authError;

      // Update the profile with additional information
      if (authData.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            full_name: newTeacher.fullName,
            phone_number: newTeacher.phoneNumber,
            location: newTeacher.location,
            role: 'teacher',
            is_first_login: true,
            temporary_password: newTeacher.temporaryPassword
          })
          .eq('id', authData.user.id);

        if (profileError) throw profileError;
      }

      // Reset form and close modal
      setNewTeacher({
        email: '',
        fullName: '',
        phoneNumber: '',
        location: '',
        temporaryPassword: '',
      });
      setShowAddModal(false);
      
      // Refresh teachers list
      await fetchTeachers();
      
      alert('Teacher added successfully!');
    } catch (error) {
      console.error('Error adding teacher:', error);
      alert('Error adding teacher. Please try again.');
    }
  };

  const generateTemporaryPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let password = '';
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewTeacher({ ...newTeacher, temporaryPassword: password });
  };

  const filteredTeachers = teachers.filter(teacher =>
    teacher.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    teacher.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const TeacherContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-64">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-emerald-500"></div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search teachers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>
          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Add Teacher
          </Button>
        </div>

        {/* Teachers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeachers.map((teacher) => (
            <Card key={teacher.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{teacher.full_name}</CardTitle>
                  <div className="flex space-x-1">
                    <button className="p-1 text-gray-400 hover:text-emerald-600">
                      <PencilIcon className="h-4 w-4" />
                    </button>
                    <button className="p-1 text-gray-400 hover:text-red-600">
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">{teacher.email}</p>
                  {teacher.phone_number && (
                    <p className="text-sm text-gray-600">{teacher.phone_number}</p>
                  )}
                  {teacher.location && (
                    <p className="text-sm text-gray-600">{teacher.location}</p>
                  )}
                </div>
                
                {teacher.subjects && teacher.subjects.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">Subjects:</p>
                    <div className="flex flex-wrap gap-2">
                      {teacher.subjects.map((subject) => (
                        <span
                          key={subject.id}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white"
                          style={{ backgroundColor: subject.color }}
                        >
                          {subject.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                    teacher.is_active 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {teacher.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <span className="text-xs text-gray-500">
                    Joined {new Date(teacher.created_at).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredTeachers.length === 0 && !loading && (
          <div className="text-center py-12">
            <UsersIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No teachers found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding your first teacher.'}
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <PortalLayout sidebarLinks={adminSidebarLinks} title="Teacher Management">
        <TeacherContent />
      </PortalLayout>

      {/* Add Teacher Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Add New Teacher</h3>
            <form onSubmit={handleAddTeacher} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newTeacher.fullName}
                  onChange={(e) => setNewTeacher({ ...newTeacher, fullName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={newTeacher.email}
                  onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={newTeacher.phoneNumber}
                  onChange={(e) => setNewTeacher({ ...newTeacher, phoneNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={newTeacher.location}
                  onChange={(e) => setNewTeacher({ ...newTeacher, location: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Temporary Password *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newTeacher.temporaryPassword}
                    onChange={(e) => setNewTeacher({ ...newTeacher, temporaryPassword: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-emerald-500 focus:border-emerald-500"
                  />
                  <Button
                    type="button"
                    onClick={generateTemporaryPassword}
                    variant="outline"
                    size="sm"
                  >
                    Generate
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Teacher will be required to change this password on first login.
                </p>
              </div>
              
              <div className="flex space-x-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  Add Teacher
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default TeacherManagementPage;
