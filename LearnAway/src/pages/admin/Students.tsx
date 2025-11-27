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
  PlusIcon,
  MagnifyingGlassIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  CalendarIcon,
  CheckIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

const navigation = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: ChartBarIcon, current: false },
  { name: 'Teachers', href: '/admin/teachers', icon: AcademicCapIcon, current: false },
  { name: 'Students', href: '/admin/students', icon: UserGroupIcon, current: true },
  { name: 'Subjects', href: '/admin/subjects', icon: BookOpenIcon, current: false },
  { name: 'Settings', href: '/admin/settings', icon: Cog6ToothIcon, current: false },
];

interface Student {
  id: string;
  full_name: string;
  email: string;
  phone_number?: string;
  grade_level?: string;
  school_name?: string;
  location?: string;
  is_active: boolean;
  created_at: string;
  role: string;
}

const Students: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');

  useEffect(() => {
    if (user) {
      fetchStudents();
    }
  }, [user]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      console.log('🔍 Starting student fetch...');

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

      // Now fetch students specifically
      const { data: studentsData, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .order('created_at', { ascending: false });

      console.log('🎯 Student query result:', { 
        data: studentsData, 
        error, 
        count: studentsData?.length,
        students: studentsData?.map(s => ({ name: s.full_name, email: s.email, role: s.role }))
      });

      if (error) {
        console.error('❌ Error fetching students:', error);
        toast.error(`Database error: ${error.message}`);
        return;
      }

      if (!studentsData || studentsData.length === 0) {
        console.log('⚠️ No students found - checking if any users exist with student role...');
        const studentCount = allProfiles?.filter(p => p.role === 'student').length || 0;
        
        if (studentCount > 0) {
          console.log(`🔧 Found ${studentCount} profiles with student role, but student query returned empty`);
          toast.error('Student data exists but query failed - check console');
        } else {
          console.log('📝 No users with student role in database');
          toast('No students found in the system');
        }
        
        setStudents([]);
        return;
      }

      console.log(`✅ Successfully loaded ${studentsData.length} students`);
      setStudents(studentsData);
      
    } catch (error: any) {
      console.error('💥 Unexpected error:', error);
      toast.error(`Unexpected error: ${error.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGrade = !selectedGrade || student.grade_level === selectedGrade;
    return matchesSearch && matchesGrade;
  });

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const gradelevels = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 
                      'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'];

  return (
    <DashboardLayout 
      sidebarLinks={navigation} 
      title="Student Management"
    >
      <div className="p-4 lg:p-8">
        {/* Header */}
        <div className="mb-6 lg:mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-4 lg:mb-0">
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Students</h1>
              <p className="text-gray-600 mt-1">
                Manage student accounts and information
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-6 lg:mb-8">
          <Card>
            <CardContent className="p-4 lg:p-6">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <UserGroupIcon className="w-6 h-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Students</p>
                  <p className="text-2xl font-bold text-gray-900">{students.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 lg:p-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <CheckIcon className="w-6 h-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active Students</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {students.filter(s => s.is_active).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 lg:p-6">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <AcademicCapIcon className="w-6 h-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Grade Levels</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {new Set(students.filter(s => s.grade_level).map(s => s.grade_level)).size}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 lg:p-6">
              <div className="flex items-center">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <CalendarIcon className="w-6 h-6 text-orange-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">New This Month</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {students.filter(s => {
                      const studentDate = new Date(s.created_at);
                      const now = new Date();
                      return studentDate.getMonth() === now.getMonth() && 
                             studentDate.getFullYear() === now.getFullYear();
                    }).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <div className="mb-6 lg:mb-8">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search students by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 lg:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="px-4 py-2 lg:py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white min-w-[150px]"
            >
              <option value="">All Grades</option>
              {gradelevels.map((grade) => (
                <option key={grade} value={grade}>{grade}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Students List */}
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500 mx-auto"></div>
                  <p className="text-gray-500 mt-4">Loading students...</p>
                </div>
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="text-center py-12">
                <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {students.length === 0 ? 'No students found' : 'No matching students'}
                </h3>
                <p className="text-gray-500">
                  {students.length === 0 
                    ? 'Students will appear here once they register for the platform.'
                    : 'Try adjusting your search or filter criteria.'
                  }
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredStudents.map((student) => (
                  <div key={student.id} className="p-4 lg:p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex items-start lg:items-center space-x-4">
                        <div className="w-10 h-10 lg:w-12 lg:h-12 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-sm lg:text-base font-medium text-emerald-700">
                            {getInitials(student.full_name)}
                          </span>
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col lg:flex-row lg:items-center lg:space-x-6">
                            <div className="mb-2 lg:mb-0">
                              <h3 className="text-base lg:text-lg font-medium text-gray-900">
                                {student.full_name}
                              </h3>
                              <div className="flex items-center text-sm text-gray-500 mt-1">
                                <EnvelopeIcon className="w-4 h-4 mr-1" />
                                <span className="truncate">{student.email}</span>
                              </div>
                            </div>
                            
                            <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                              {student.grade_level && (
                                <div className="flex items-center">
                                  <AcademicCapIcon className="w-4 h-4 mr-1" />
                                  <span>{student.grade_level}</span>
                                </div>
                              )}
                              
                              {student.phone_number && (
                                <div className="flex items-center">
                                  <PhoneIcon className="w-4 h-4 mr-1" />
                                  <span>{student.phone_number}</span>
                                </div>
                              )}
                              
                              {student.location && (
                                <div className="flex items-center">
                                  <MapPinIcon className="w-4 h-4 mr-1" />
                                  <span>{student.location}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4 mt-4 lg:mt-0">
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${student.is_active ? 'bg-green-400' : 'bg-red-400'}`}></div>
                          <span className={`text-sm font-medium ${student.is_active ? 'text-green-600' : 'text-red-600'}`}>
                            {student.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        
                        <span className="text-sm text-gray-500">
                          Joined {formatDate(student.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Students;