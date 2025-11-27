import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database Types
export interface User {
  id: string
  email: string
  user_type: 'student' | 'teacher' | 'admin'
  full_name: string
  created_at: string
  updated_at: string
}

export interface Lesson {
  id: string
  title: string
  description: string
  content: string
  subject: string
  grade_level: number
  created_by: string
  created_at: string
  updated_at: string
}

export interface Quiz {
  id: string
  lesson_id: string
  title: string
  questions: QuizQuestion[]
  created_by: string
  created_at: string
  updated_at: string
}

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  correct_answer: number
  explanation?: string
}

export interface StudentProgress {
  id: string
  student_id: string
  lesson_id: string
  quiz_id?: string
  completed: boolean
  score?: number
  completed_at?: string
  created_at: string
}