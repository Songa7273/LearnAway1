import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { studentSidebarLinks } from '@/lib/studentNavigation';
import toast from 'react-hot-toast';
import {
  ArrowDownTrayIcon,
  ArrowLeftIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';

interface CertificateData {
  studentName: string;
  courseName: string;
  completionDate: string;
  teacherName: string;
  grade: string;
}

const Certificate: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const certificateRef = useRef<HTMLDivElement>(null);

  const [data, setData] = useState<CertificateData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && courseId) {
      loadCertificateData();
    }
  }, [user, courseId]);

  const loadCertificateData = async () => {
    if (!user || !courseId) return;

    try {
      setLoading(true);

      // Check if course is completed
      const { data: enrollment, error: enrollmentError } = await supabase
        .from('enrollments')
        .select('completed_at, progress_percentage')
        .eq('student_id', user.id)
        .eq('course_id', courseId)
        .single();

      if (enrollmentError) throw enrollmentError;

      if (!enrollment.completed_at || enrollment.progress_percentage < 100) {
        toast.error('Complete the course to get your certificate');
        navigate(`/student/courses/${courseId}`);
        return;
      }

      // Load course and teacher info
      const { data: course, error: courseError } = await supabase
        .from('courses')
        .select('title, teacher_id')
        .eq('id', courseId)
        .single();

      if (courseError) throw courseError;

      const { data: teacher } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', course.teacher_id)
        .single();

      // Calculate average quiz score
      const { data: quizzes } = await supabase
        .from('quizzes')
        .select('id')
        .eq('course_id', courseId);

      let averageScore = 0;
      if (quizzes && quizzes.length > 0) {
        const { data: attempts } = await supabase
          .from('quiz_attempts')
          .select('score, max_score')
          .eq('student_id', user.id)
          .in(
            'quiz_id',
            quizzes.map((q) => q.id)
          );

        if (attempts && attempts.length > 0) {
          const total = attempts.reduce((sum, a) => sum + a.score, 0);
          const maxTotal = attempts.reduce((sum, a) => sum + a.max_score, 0);
          averageScore = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
        }
      }

      const grade = averageScore >= 90 ? 'A' : averageScore >= 80 ? 'B' : averageScore >= 70 ? 'C' : 'Pass';

      setData({
        studentName: profile?.full_name || 'Student',
        courseName: course.title,
        completionDate: new Date(enrollment.completed_at).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
        teacherName: teacher?.full_name || 'Instructor',
        grade,
      });
    } catch (error: any) {
      console.error('Error loading certificate:', error);
      toast.error('Failed to load certificate');
    } finally {
      setLoading(false);
    }
  };

  const downloadCertificate = async () => {
    if (!certificateRef.current || !data) return;

    try {
      // Use html2canvas to convert to image
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(certificateRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
      });

      // Convert to blob and download
      canvas.toBlob((blob: Blob | null) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${data.courseName.replace(/\s+/g, '_')}_Certificate.png`;
          link.click();
          URL.revokeObjectURL(url);
          toast.success('Certificate downloaded!');
        }
      });
    } catch (error) {
      console.error('Error downloading certificate:', error);
      toast.error('Failed to download certificate');
    }
  };

  if (loading) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="Certificate">
        <div className="animate-pulse">
          <div className="h-96 bg-gray-200 rounded-lg"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="Certificate">
        <Card>
          <CardContent className="text-center py-12">
            <TrophyIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Certificate not available</h3>
            <p className="text-gray-600 mb-4">Complete the course to earn your certificate</p>
            <Button onClick={() => navigate('/student/dashboard')}>
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout sidebarLinks={studentSidebarLinks} title="Your Certificate">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={() => navigate('/student/dashboard')}>
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <Button onClick={downloadCertificate}>
            <ArrowDownTrayIcon className="h-5 w-5 mr-2" />
            Download Certificate
          </Button>
        </div>

        {/* Certificate */}
        <div
          ref={certificateRef}
          className="bg-white p-12 rounded-lg shadow-2xl border-8 border-emerald-600"
          style={{
            background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
          }}
        >
          {/* Header */}
          <div className="text-center mb-8">
            <TrophyIcon className="h-20 w-20 text-emerald-600 mx-auto mb-4" />
            <h1 className="text-5xl font-bold text-gray-900 mb-2" style={{ fontFamily: 'Georgia, serif' }}>
              Certificate of Completion
            </h1>
            <div className="w-32 h-1 bg-emerald-600 mx-auto"></div>
          </div>

          {/* Body */}
          <div className="text-center space-y-6 mb-8">
            <p className="text-xl text-gray-700">This is to certify that</p>

            <h2
              className="text-4xl font-bold text-emerald-700 py-2"
              style={{ fontFamily: 'Georgia, serif' }}
            >
              {data.studentName}
            </h2>

            <p className="text-xl text-gray-700">has successfully completed the course</p>

            <h3
              className="text-3xl font-semibold text-gray-900 py-2"
              style={{ fontFamily: 'Georgia, serif' }}
            >
              {data.courseName}
            </h3>

            <p className="text-lg text-gray-600">
              with a grade of <span className="font-bold text-emerald-700">{data.grade}</span>
            </p>

            <p className="text-lg text-gray-600 pt-4">
              Completed on <span className="font-semibold">{data.completionDate}</span>
            </p>
          </div>

          {/* Footer */}
          <div className="flex justify-between items-end pt-8 border-t-2 border-emerald-600">
            <div className="text-center">
              <div className="border-t-2 border-gray-400 pt-2 w-48">
                <p className="font-semibold text-gray-900">{data.teacherName}</p>
                <p className="text-sm text-gray-600">Course Instructor</p>
              </div>
            </div>

            <div className="text-center">
              <div className="border-t-2 border-gray-400 pt-2 w-48">
                <p className="font-semibold text-gray-900">LearnAway Platform</p>
                <p className="text-sm text-gray-600">Online Learning System</p>
              </div>
            </div>
          </div>

          {/* Seal */}
          <div className="flex justify-center mt-8">
            <div className="w-24 h-24 rounded-full bg-emerald-600 flex items-center justify-center border-4 border-emerald-800">
              <TrophyIcon className="h-12 w-12 text-white" />
            </div>
          </div>
        </div>

        {/* Instructions */}
        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-900 mb-2">About Your Certificate</h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
              <li>This certificate verifies your successful completion of the course</li>
              <li>Click "Download Certificate" to save it as an image</li>
              <li>You can share this certificate on social media or with employers</li>
              <li>Your certificate is always available in your completed courses</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Certificate;
