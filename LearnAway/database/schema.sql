-- LearnAway Platform Database Schema
-- Based on SRS Requirements for Rural Education Platform

-- Create custom types
CREATE TYPE user_role AS ENUM ('student', 'teacher', 'admin');
CREATE TYPE quiz_question_type AS ENUM ('multiple_choice', 'true_false', 'short_answer', 'essay');
CREATE TYPE content_status AS ENUM ('draft', 'published', 'archived');

-- Users table (extends Supabase auth.users)
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'student',
    school_name TEXT,
    grade_level TEXT,
    location TEXT,
    phone_number TEXT,
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    is_first_login BOOLEAN DEFAULT true, -- For password change requirement
    temporary_password TEXT, -- Store temp password for teachers
    created_by UUID REFERENCES public.profiles(id), -- Admin who created the account
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Teacher Subject Assignments (Admin assigns teachers to subjects)
CREATE TABLE public.teacher_subject_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    teacher_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL, -- Admin who made the assignment
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true,
    UNIQUE(teacher_id, subject_id)
);

-- Subjects table
CREATE TABLE public.subjects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT,
    color TEXT DEFAULT '#10b981',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Courses table
CREATE TABLE public.courses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    thumbnail_url TEXT,
    grade_level TEXT NOT NULL,
    duration_weeks INTEGER DEFAULT 1,
    difficulty_level TEXT CHECK (difficulty_level IN ('beginner', 'intermediate', 'advanced')),
    language TEXT DEFAULT 'en',
    status content_status DEFAULT 'draft',
    is_featured BOOLEAN DEFAULT false,
    enrollment_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Lessons table
CREATE TABLE public.lessons (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    content TEXT, -- Rich text content
    video_url TEXT,
    audio_url TEXT,
    document_url TEXT,
    order_index INTEGER NOT NULL,
    duration_minutes INTEGER DEFAULT 30,
    status content_status DEFAULT 'draft',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(course_id, order_index)
);

-- Quizzes table
CREATE TABLE public.quizzes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE NULL,
    title TEXT NOT NULL,
    description TEXT,
    instructions TEXT,
    time_limit_minutes INTEGER DEFAULT 30,
    passing_score INTEGER DEFAULT 70,
    max_attempts INTEGER DEFAULT 3,
    shuffle_questions BOOLEAN DEFAULT true,
    show_correct_answers BOOLEAN DEFAULT true,
    status content_status DEFAULT 'draft',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Quiz Questions table
CREATE TABLE public.quiz_questions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    quiz_id UUID REFERENCES public.quizzes(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type quiz_question_type NOT NULL,
    points INTEGER DEFAULT 1,
    order_index INTEGER NOT NULL,
    explanation TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(quiz_id, order_index)
);

-- Quiz Question Options table (for multiple choice)
CREATE TABLE public.quiz_question_options (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    question_id UUID REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    is_correct BOOLEAN DEFAULT false,
    order_index INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(question_id, order_index)
);

-- Student Enrollments table
CREATE TABLE public.enrollments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE NULL,
    progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
    last_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true,
    UNIQUE(student_id, course_id)
);

-- Lesson Progress table
CREATE TABLE public.lesson_progress (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
    is_completed BOOLEAN DEFAULT false,
    time_spent_minutes INTEGER DEFAULT 0,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE NULL,
    last_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(student_id, lesson_id)
);

-- Quiz Attempts table
CREATE TABLE public.quiz_attempts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    quiz_id UUID REFERENCES public.quizzes(id) ON DELETE CASCADE,
    attempt_number INTEGER NOT NULL,
    score INTEGER DEFAULT 0,
    max_score INTEGER NOT NULL,
    percentage REAL GENERATED ALWAYS AS (
        CASE WHEN max_score > 0 THEN (score::REAL / max_score::REAL) * 100 ELSE 0 END
    ) STORED,
    is_passed BOOLEAN DEFAULT false,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE NULL,
    time_taken_minutes INTEGER,
    answers JSONB DEFAULT '[]'::jsonb,
    UNIQUE(student_id, quiz_id, attempt_number)
);

-- Notifications table
CREATE TABLE public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
    is_read BOOLEAN DEFAULT false,
    action_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Course Analytics table
CREATE TABLE public.course_analytics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    total_enrollments INTEGER DEFAULT 0,
    active_students INTEGER DEFAULT 0,
    completion_rate REAL DEFAULT 0,
    average_score REAL DEFAULT 0,
    total_time_spent INTEGER DEFAULT 0,
    date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(course_id, date)
);

-- Create indexes for performance
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_school ON public.profiles(school_name);
CREATE INDEX idx_courses_teacher ON public.courses(teacher_id);
CREATE INDEX idx_courses_subject ON public.courses(subject_id);
CREATE INDEX idx_courses_status ON public.courses(status);
CREATE INDEX idx_lessons_course ON public.lessons(course_id);
CREATE INDEX idx_lessons_order ON public.lessons(course_id, order_index);
CREATE INDEX idx_quizzes_course ON public.quizzes(course_id);
CREATE INDEX idx_enrollments_student ON public.enrollments(student_id);
CREATE INDEX idx_enrollments_course ON public.enrollments(course_id);
CREATE INDEX idx_lesson_progress_student ON public.lesson_progress(student_id);
CREATE INDEX idx_quiz_attempts_student ON public.quiz_attempts(student_id);
CREATE INDEX idx_notifications_user ON public.notifications(user_id);
CREATE INDEX idx_notifications_unread ON public.notifications(user_id, is_read);
CREATE INDEX idx_teacher_assignments_teacher ON public.teacher_subject_assignments(teacher_id);
CREATE INDEX idx_teacher_assignments_subject ON public.teacher_subject_assignments(subject_id);

-- Row Level Security Policies

-- Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Teachers can view student profiles in their courses" ON public.profiles FOR SELECT USING (
    role = 'student' AND EXISTS (
        SELECT 1 FROM public.enrollments e
        JOIN public.courses c ON e.course_id = c.id
        WHERE e.student_id = profiles.id AND c.teacher_id = auth.uid()
    )
);

-- Courses
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view published courses" ON public.courses FOR SELECT USING (status = 'published');
CREATE POLICY "Teachers can manage their own courses" ON public.courses FOR ALL USING (teacher_id = auth.uid());
CREATE POLICY "Admins can manage all courses" ON public.courses FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Lessons
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can view lessons in enrolled courses" ON public.lessons FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.enrollments e
        JOIN public.courses c ON e.course_id = c.id
        WHERE c.id = lessons.course_id AND e.student_id = auth.uid() AND c.status = 'published'
    )
);
CREATE POLICY "Teachers can manage lessons in their courses" ON public.lessons FOR ALL USING (
    EXISTS (SELECT 1 FROM public.courses WHERE id = lessons.course_id AND teacher_id = auth.uid())
);

-- Enrollments
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can view own enrollments" ON public.enrollments FOR SELECT USING (student_id = auth.uid());
CREATE POLICY "Students can enroll in courses" ON public.enrollments FOR INSERT WITH CHECK (student_id = auth.uid());
CREATE POLICY "Teachers can view enrollments in their courses" ON public.enrollments FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.courses WHERE id = enrollments.course_id AND teacher_id = auth.uid())
);

-- Quiz Attempts
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can manage own quiz attempts" ON public.quiz_attempts FOR ALL USING (student_id = auth.uid());
CREATE POLICY "Teachers can view quiz attempts in their courses" ON public.quiz_attempts FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.quizzes q
        JOIN public.courses c ON q.course_id = c.id
        WHERE q.id = quiz_attempts.quiz_id AND c.teacher_id = auth.uid()
    )
);

-- Teacher Subject Assignments
ALTER TABLE public.teacher_subject_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Teachers can view their own assignments" ON public.teacher_subject_assignments FOR SELECT USING (teacher_id = auth.uid());
CREATE POLICY "Admins can manage all assignments" ON public.teacher_subject_assignments FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Insert default subjects
INSERT INTO public.subjects (name, description, icon, color) VALUES
('Mathematics', 'Numbers, algebra, geometry, and problem solving', '🔢', '#3b82f6'),
('Science', 'Biology, chemistry, physics, and environmental science', '🔬', '#10b981'),
('English Language', 'Reading, writing, grammar, and literature', '📚', '#8b5cf6'),
('French Language', 'French language learning and literature', '🇫🇷', '#f59e0b'),
('History', 'World history, African history, and social studies', '📜', '#ef4444'),
('Geography', 'Physical and human geography of Africa and the world', '🌍', '#06b6d4'),
('Computer Science', 'Programming, digital literacy, and technology', '💻', '#6366f1'),
('Life Skills', 'Personal development, health, and practical skills', '🎯', '#84cc16');

-- Create functions for common operations
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON public.courses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_lessons_updated_at BEFORE UPDATE ON public.lessons FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON public.subjects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate course progress
CREATE OR REPLACE FUNCTION calculate_course_progress(student_uuid UUID, course_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    total_lessons INTEGER;
    completed_lessons INTEGER;
    progress_percentage INTEGER;
BEGIN
    SELECT COUNT(*) INTO total_lessons
    FROM public.lessons
    WHERE course_id = course_uuid AND status = 'published';
    
    SELECT COUNT(*) INTO completed_lessons
    FROM public.lesson_progress lp
    JOIN public.lessons l ON lp.lesson_id = l.id
    WHERE lp.student_id = student_uuid 
    AND l.course_id = course_uuid 
    AND lp.is_completed = true
    AND l.status = 'published';
    
    IF total_lessons = 0 THEN
        progress_percentage = 0;
    ELSE
        progress_percentage = (completed_lessons * 100) / total_lessons;
    END IF;
    
    -- Update enrollment progress
    UPDATE public.enrollments
    SET progress_percentage = calculate_course_progress.progress_percentage,
        last_accessed_at = NOW(),
        completed_at = CASE WHEN calculate_course_progress.progress_percentage = 100 THEN NOW() ELSE NULL END
    WHERE student_id = student_uuid AND course_id = course_uuid;
    
    RETURN progress_percentage;
END;
$$ LANGUAGE plpgsql;

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), 'student');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY definer;

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();