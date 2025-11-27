import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { teacherSidebarLinks } from '@/lib/navigation';
import toast from 'react-hot-toast';
import {
  PlusIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  QuestionMarkCircleIcon,
  XMarkIcon,
  ClockIcon,
  TrophyIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline';

interface Course {
  id: string;
  title: string;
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
  course_id: string;
  created_at: string;
  course?: Course;
  questions_count?: number;
}

interface QuizQuestion {
  id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'true_false' | 'short_answer' | 'essay';
  points: number;
  order_index: number;
  explanation: string;
  options?: QuizQuestionOption[];
}

interface QuizQuestionOption {
  id: string;
  option_text: string;
  is_correct: boolean;
  order_index: number;
}

interface QuizFormData {
  title: string;
  description: string;
  instructions: string;
  course_id: string;
  time_limit_minutes: number;
  passing_score: number;
  max_attempts: number;
  shuffle_questions: boolean;
  show_correct_answers: boolean;
  status: 'draft' | 'published';
}

interface QuestionFormData {
  question_text: string;
  question_type: 'multiple_choice' | 'true_false' | 'short_answer' | 'essay';
  points: number;
  explanation: string;
  options: { text: string; is_correct: boolean }[];
}

const TeacherQuizzes: React.FC = () => {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  
  const [quizFormData, setQuizFormData] = useState<QuizFormData>({
    title: '',
    description: '',
    instructions: '',
    course_id: '',
    time_limit_minutes: 30,
    passing_score: 70,
    max_attempts: 3,
    shuffle_questions: true,
    show_correct_answers: true,
    status: 'draft',
  });

  const [questionFormData, setQuestionFormData] = useState<QuestionFormData>({
    question_text: '',
    question_type: 'multiple_choice',
    points: 1,
    explanation: '',
    options: [
      { text: '', is_correct: false },
      { text: '', is_correct: false },
      { text: '', is_correct: false },
      { text: '', is_correct: false },
    ],
  });

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([loadQuizzes(), loadCourses()]);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadQuizzes = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('quizzes')
      .select(`
        *,
        course:courses (
          id,
          title
        ),
        questions:quiz_questions (count)
      `)
      .eq('courses.teacher_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching quizzes:', error);
      throw error;
    }

    const quizzesWithCounts = (data || []).map((quiz: any) => ({
      ...quiz,
      questions_count: Array.isArray(quiz.questions) ? quiz.questions[0]?.count || 0 : 0,
    }));

    setQuizzes(quizzesWithCounts);
  };

  const loadCourses = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('courses')
      .select('id, title')
      .eq('teacher_id', user.id)
      .order('title');

    if (error) {
      console.error('Error fetching courses:', error);
      throw error;
    }

    setCourses(data || []);
  };

  const loadQuestions = async (quizId: string) => {
    const { data, error } = await supabase
      .from('quiz_questions')
      .select(`
        *,
        options:quiz_question_options (*)
      `)
      .eq('quiz_id', quizId)
      .order('order_index');

    if (error) {
      console.error('Error fetching questions:', error);
      throw error;
    }

    setQuestions(data || []);
  };

  // Parse formatted quiz text into structured questions
  const parseQuizContent = (content: string) => {
    console.log('Parsing content:', content);
    console.log('Content length:', content.length);
    
    const questions = [];
    
    // Split by double newlines OR by question numbers
    const lines = content.split('\n');
    let currentQuestion: any = null;
    let correctAnswer = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Check if this is a question (starts with number followed by period)
      const questionMatch = line.match(/^(\d+)\.\s+(.+)$/);
      
      if (questionMatch) {
        // Save previous question if exists
        if (currentQuestion && currentQuestion.options.length > 0) {
          questions.push(currentQuestion);
        }

        const questionNumber = parseInt(questionMatch[1]);
        const questionText = questionMatch[2];
        
        currentQuestion = {
          question_text: questionText,
          question_type: 'multiple_choice',
          points: 1,
          order_index: questionNumber,
          options: [],
          explanation: ''
        };
        correctAnswer = '';
        console.log('Found question:', questionNumber, questionText);
        continue;
      }

      if (!currentQuestion) continue;

      // Check for option (A. B. C. D.)
      const optionMatch = line.match(/^([A-D])\.\s+(.+)$/);
      if (optionMatch) {
        const optionLetter = optionMatch[1];
        const optionText = optionMatch[2];
        currentQuestion.options.push({
          option_text: optionText,
          is_correct: false,
          order_index: optionLetter.charCodeAt(0) - 65 // A=0, B=1, C=2, D=3
        });
        console.log('Found option:', optionLetter, optionText);
        continue;
      }

      // Check for correct answer marker (multiple patterns)
      const correctMatch = line.match(/correct\s*answer:\s*([A-D])/i);
      if (correctMatch) {
        correctAnswer = correctMatch[1].toUpperCase();
        console.log('Found correct answer:', correctAnswer);
        
        // Mark the correct answer
        if (currentQuestion.options.length > 0) {
          const correctIndex = correctAnswer.charCodeAt(0) - 65; // A=0, B=1, etc
          if (currentQuestion.options[correctIndex]) {
            currentQuestion.options[correctIndex].is_correct = true;
          }
        }
        continue;
      }

      // Check for True/False answer
      const trueFalseMatch = line.match(/Answer:\s*(❌|✅)?\s*(True|False)/i);
      if (trueFalseMatch) {
        currentQuestion.question_type = 'true_false';
        currentQuestion.options = [
          { option_text: 'True', is_correct: trueFalseMatch[2].toLowerCase() === 'true', order_index: 0 },
          { option_text: 'False', is_correct: trueFalseMatch[2].toLowerCase() === 'false', order_index: 1 }
        ];
        continue;
      }

      // Any other line is treated as explanation (if not empty and question exists)
      if (line && currentQuestion.options.length > 0) {
        currentQuestion.explanation += (currentQuestion.explanation ? ' ' : '') + line;
      }
    }

    // Add last question
    if (currentQuestion && currentQuestion.options.length > 0) {
      questions.push(currentQuestion);
    }

    console.log('Total questions parsed:', questions.length);
    console.log('Questions:', questions);
    
    return questions;
  };

  // Save parsed questions to database
  const saveQuizQuestions = async (quizId: string, parsedQuestions: any[]) => {
    try {
      // Delete existing questions for this quiz
      await supabase
        .from('quiz_questions')
        .delete()
        .eq('quiz_id', quizId);

      // Insert new questions
      for (const question of parsedQuestions) {
        const { data: questionData, error: questionError } = await supabase
          .from('quiz_questions')
          .insert({
            quiz_id: quizId,
            question_text: question.question_text,
            question_type: question.question_type,
            points: question.points,
            order_index: question.order_index,
            explanation: question.explanation || null
          })
          .select()
          .single();

        if (questionError) throw questionError;

        // Insert options for this question
        if (question.options && question.options.length > 0) {
          const optionsToInsert = question.options.map((opt: any) => ({
            question_id: questionData.id,
            option_text: opt.option_text,
            is_correct: opt.is_correct,
            order_index: opt.order_index
          }));

          const { error: optionsError } = await supabase
            .from('quiz_question_options')
            .insert(optionsToInsert);

          if (optionsError) throw optionsError;
        }
      }

      return parsedQuestions.length;
    } catch (error) {
      console.error('Error saving quiz questions:', error);
      throw error;
    }
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      // Create the quiz first
      const { data, error } = await supabase
        .from('quizzes')
        .insert(quizFormData)
        .select(`
          *,
          course:courses (
            id,
            title
          )
        `)
        .single();

      if (error) throw error;

      // Parse and save questions if instructions contain formatted content
      let questionsCount = 0;
      if (quizFormData.instructions && quizFormData.instructions.trim()) {
        try {
          const parsedQuestions = parseQuizContent(quizFormData.instructions);
          questionsCount = await saveQuizQuestions(data.id, parsedQuestions);
          toast.success(`Quiz created with ${questionsCount} questions!`);
        } catch (parseError) {
          console.error('Error parsing questions:', parseError);
          toast.error('Quiz created, but questions could not be parsed. Check format.');
        }
      } else {
        toast.success('Quiz created successfully!');
      }

      const newQuiz = { ...data, questions_count: questionsCount };
      setQuizzes(prev => [newQuiz, ...prev]);
      setShowQuizModal(false);
      resetQuizForm();
    } catch (error: any) {
      console.error('Error creating quiz:', error);
      toast.error('Failed to create quiz: ' + error.message);
    }
  };

  const handleUpdateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuiz) return;

    try {
      // Update the quiz
      const { data, error } = await supabase
        .from('quizzes')
        .update(quizFormData)
        .eq('id', editingQuiz.id)
        .select(`
          *,
          course:courses (
            id,
            title
          )
        `)
        .single();

      if (error) throw error;

      // Parse and save questions if instructions contain formatted content
      let questionsCount = editingQuiz.questions_count || 0;
      if (quizFormData.instructions && quizFormData.instructions.trim()) {
        try {
          const parsedQuestions = parseQuizContent(quizFormData.instructions);
          questionsCount = await saveQuizQuestions(data.id, parsedQuestions);
          toast.success(`Quiz updated with ${questionsCount} questions!`);
        } catch (parseError) {
          console.error('Error parsing questions:', parseError);
          toast.error('Quiz updated, but questions could not be parsed. Check format.');
        }
      } else {
        toast.success('Quiz updated successfully!');
      }

      const updatedQuiz = { ...data, questions_count: questionsCount };
      setQuizzes(prev => 
        prev.map(quiz => 
          quiz.id === editingQuiz.id ? updatedQuiz : quiz
        )
      );
      setEditingQuiz(null);
      setShowQuizModal(false);
      resetQuizForm();
    } catch (error: any) {
      console.error('Error updating quiz:', error);
      toast.error('Failed to update quiz: ' + error.message);
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (!confirm('Are you sure you want to delete this quiz? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('quizzes')
        .delete()
        .eq('id', quizId);

      if (error) throw error;

      setQuizzes(prev => prev.filter(quiz => quiz.id !== quizId));
      toast.success('Quiz deleted successfully!');
    } catch (error: any) {
      console.error('Error deleting quiz:', error);
      toast.error('Failed to delete quiz: ' + error.message);
    }
  };

  // Commented out unused function - can be re-enabled when question modal is implemented
  /*
  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuiz) return;

    try {
      const nextOrderIndex = questions.length + 1;

      // Insert question
      const { data: questionData, error: questionError } = await supabase
        .from('quiz_questions')
        .insert({
          quiz_id: selectedQuiz.id,
          question_text: questionFormData.question_text,
          question_type: questionFormData.question_type,
          points: questionFormData.points,
          explanation: questionFormData.explanation,
          order_index: nextOrderIndex,
        })
        .select()
        .single();

      if (questionError) throw questionError;

      // Insert options for multiple choice questions
      if (questionFormData.question_type === 'multiple_choice') {
        const options = questionFormData.options
          .filter(opt => opt.text.trim())
          .map((opt, index) => ({
            question_id: questionData.id,
            option_text: opt.text,
            is_correct: opt.is_correct,
            order_index: index + 1,
          }));

        if (options.length > 0) {
          const { error: optionsError } = await supabase
            .from('quiz_question_options')
            .insert(options);

          if (optionsError) throw optionsError;
        }
      }

      await loadQuestions(selectedQuiz.id);
      setShowQuestionModal(false);
      resetQuestionForm();
      toast.success('Question added successfully!');
    } catch (error: any) {
      console.error('Error adding question:', error);
      toast.error('Failed to add question: ' + error.message);
    }
  };
  */

  const resetQuizForm = () => {
    setQuizFormData({
      title: '',
      description: '',
      instructions: '',
      course_id: '',
      time_limit_minutes: 30,
      passing_score: 70,
      max_attempts: 3,
      shuffle_questions: true,
      show_correct_answers: true,
      status: 'draft',
    });
  };

  const resetQuestionForm = () => {
    setQuestionFormData({
      question_text: '',
      question_type: 'multiple_choice',
      points: 1,
      explanation: '',
      options: [
        { text: '', is_correct: false },
        { text: '', is_correct: false },
        { text: '', is_correct: false },
        { text: '', is_correct: false },
      ],
    });
  };

  const openEditModal = (quiz: Quiz) => {
    setEditingQuiz(quiz);
    setQuizFormData({
      title: quiz.title,
      description: quiz.description,
      instructions: quiz.instructions,
      course_id: quiz.course_id,
      time_limit_minutes: quiz.time_limit_minutes,
      passing_score: quiz.passing_score,
      max_attempts: quiz.max_attempts,
      shuffle_questions: quiz.shuffle_questions,
      show_correct_answers: quiz.show_correct_answers,
      status: quiz.status === 'archived' ? 'draft' : quiz.status as 'draft' | 'published',
    });
  };

  const handleReparseQuestions = async (quiz: Quiz) => {
    if (!quiz.instructions || !quiz.instructions.trim()) {
      toast.error('No quiz content to parse. Please add questions in the edit form.');
      return;
    }

    try {
      console.log('Attempting to parse quiz instructions:', quiz.instructions);
      const parsedQuestions = parseQuizContent(quiz.instructions);
      
      if (parsedQuestions.length === 0) {
        toast.error('No questions found. Check the format in console or edit the quiz.');
        return;
      }
      
      const questionsCount = await saveQuizQuestions(quiz.id, parsedQuestions);
      
      // Update the quiz in state with new count
      setQuizzes(prev => 
        prev.map(q => 
          q.id === quiz.id ? { ...q, questions_count: questionsCount } : q
        )
      );
      
      // Reload questions if viewing this quiz
      if (selectedQuiz?.id === quiz.id) {
        await loadQuestions(quiz.id);
      }
      
      toast.success(`Successfully parsed ${questionsCount} questions!`);
    } catch (error: any) {
      console.error('Error re-parsing questions:', error);
      toast.error('Failed to parse questions: ' + error.message);
    }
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

  if (loading) {
    return (
      <DashboardLayout sidebarLinks={teacherSidebarLinks} title="Quiz Management">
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
    <DashboardLayout sidebarLinks={teacherSidebarLinks} title="Quiz Management">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quiz Management</h1>
            <p className="text-gray-600">Create and manage quizzes for your courses</p>
          </div>
          <Button onClick={() => setShowQuizModal(true)}>
            <PlusIcon className="h-4 w-4 mr-2" />
            Create Quiz
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-emerald-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">{quizzes.length}</div>
                  <div className="text-sm text-gray-600">Total Quizzes</div>
                </div>
                <QuestionMarkCircleIcon className="h-8 w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {quizzes.filter(q => q.status === 'published').length}
                  </div>
                  <div className="text-sm text-gray-600">Published</div>
                </div>
                <EyeIcon className="h-8 w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {quizzes.reduce((sum, quiz) => sum + (quiz.questions_count || 0), 0)}
                  </div>
                  <div className="text-sm text-gray-600">Total Questions</div>
                </div>
                <ClipboardDocumentListIcon className="h-8 w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {Math.round(quizzes.reduce((sum, quiz) => sum + quiz.passing_score, 0) / (quizzes.length || 1))}%
                  </div>
                  <div className="text-sm text-gray-600">Avg. Pass Score</div>
                </div>
                <TrophyIcon className="h-8 w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quizzes Grid */}
        {quizzes.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <QuestionMarkCircleIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No quizzes yet</h3>
              <p className="text-gray-600 mb-4">Create your first quiz to assess student learning</p>
              <Button onClick={() => setShowQuizModal(true)}>
                <PlusIcon className="h-4 w-4 mr-2" />
                Create Your First Quiz
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz) => (
              <Card key={quiz.id} className="hover:shadow-lg transition-all duration-300 border-emerald-100">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <QuestionMarkCircleIcon className="h-8 w-8 text-emerald-600 flex-shrink-0" />
                    {getStatusBadge(quiz.status)}
                  </div>
                  <CardTitle className="text-lg line-clamp-2">{quiz.title}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {quiz.description || 'No description provided'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-sm text-gray-600">
                    <div className="font-medium">{quiz.course?.title || 'Course not found'}</div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm text-gray-500">
                    <div className="flex items-center">
                      <ClockIcon className="h-4 w-4 mr-1" />
                      {quiz.time_limit_minutes} min
                    </div>
                    <div className="flex items-center">
                      <TrophyIcon className="h-4 w-4 mr-1" />
                      {quiz.passing_score}% pass
                    </div>
                    <div>
                      {quiz.questions_count || 0} questions
                    </div>
                    <div>
                      {quiz.max_attempts} attempts
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 pt-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => {
                        setSelectedQuiz(quiz);
                        loadQuestions(quiz.id);
                      }}
                    >
                      <EyeIcon className="h-4 w-4 mr-1" />
                      Questions
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEditModal(quiz)}>
                      <PencilIcon className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleDeleteQuiz(quiz.id)}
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

      {/* Quiz Form Modal */}
      {(showQuizModal || editingQuiz) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-3xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">
                {editingQuiz ? 'Edit Quiz' : 'Create New Quiz'}
              </h3>
              <button 
                onClick={() => {
                  setShowQuizModal(false);
                  setEditingQuiz(null);
                  resetQuizForm();
                }} 
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={editingQuiz ? handleUpdateQuiz : handleCreateQuiz} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quiz Title *
                </label>
                <input
                  type="text"
                  required
                  value={quizFormData.title}
                  onChange={(e) => {
                    const value = e.target.value;
                    setQuizFormData(prev => ({ ...prev, title: value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="e.g., World War I Quiz"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Course *
                </label>
                <select
                  required
                  value={quizFormData.course_id}
                  onChange={(e) => {
                    const value = e.target.value;
                    setQuizFormData(prev => ({ ...prev, course_id: value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Select a course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quiz Instructions
                </label>
                <textarea
                  rows={2}
                  value={quizFormData.description}
                  onChange={(e) => {
                    const value = e.target.value;
                    setQuizFormData(prev => ({ ...prev, description: value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Brief instructions for students (e.g., 'Read each question carefully...')"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quiz Questions (Multiple Choice Format) *
                </label>
                <div className="mb-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800">
                  <p className="font-medium mb-1">📝 Format Instructions:</p>
                  <p className="text-xs">Write your questions in this format:</p>
                  <pre className="text-xs mt-1 whitespace-pre-wrap">
1. Question text here?

A. Option 1
B. Option 2
C. Option 3
D. Option 4
✅ Correct Answer: B

2. Another question here?

A. Option 1
B. Option 2
C. Option 3
D. Option 4
✅ Correct Answer: A</pre>
                </div>
                <textarea
                  rows={12}
                  required
                  value={quizFormData.instructions}
                  onChange={(e) => {
                    const value = e.target.value;
                    setQuizFormData(prev => ({ ...prev, instructions: value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono text-sm"
                  placeholder="Paste or type your multiple choice questions here in the format shown above..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Time Limit (minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={quizFormData.time_limit_minutes}
                    onChange={(e) => {
                      const value = e.target.value === '' ? '' : parseInt(e.target.value);
                      setQuizFormData(prev => ({ ...prev, time_limit_minutes: value as number }));
                    }}
                    onBlur={(e) => {
                      if (e.target.value === '' || parseInt(e.target.value) < 1) {
                        setQuizFormData(prev => ({ ...prev, time_limit_minutes: 30 }));
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Passing Score (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={quizFormData.passing_score}
                    onChange={(e) => {
                      const value = e.target.value === '' ? '' : parseInt(e.target.value);
                      setQuizFormData(prev => ({ ...prev, passing_score: value as number }));
                    }}
                    onBlur={(e) => {
                      if (e.target.value === '' || parseInt(e.target.value) < 0) {
                        setQuizFormData(prev => ({ ...prev, passing_score: 70 }));
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Attempts
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={quizFormData.max_attempts}
                    onChange={(e) => {
                      const value = e.target.value === '' ? '' : parseInt(e.target.value);
                      setQuizFormData(prev => ({ ...prev, max_attempts: value as number }));
                    }}
                    onBlur={(e) => {
                      if (e.target.value === '' || parseInt(e.target.value) < 1) {
                        setQuizFormData(prev => ({ ...prev, max_attempts: 3 }));
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={quizFormData.shuffle_questions}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setQuizFormData(prev => ({ ...prev, shuffle_questions: checked }));
                      }}
                      className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="ml-2 text-sm font-medium text-gray-700">Shuffle Questions</span>
                  </label>
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={quizFormData.show_correct_answers}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setQuizFormData(prev => ({ ...prev, show_correct_answers: checked }));
                      }}
                      className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="ml-2 text-sm font-medium text-gray-700">Show Correct Answers</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={quizFormData.status}
                  onChange={(e) => {
                    const value = e.target.value as 'draft' | 'published';
                    setQuizFormData(prev => ({ ...prev, status: value }));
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
                    setShowQuizModal(false);
                    setEditingQuiz(null);
                    resetQuizForm();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingQuiz ? 'Update Quiz' : 'Create Quiz'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Questions Modal */}
      {selectedQuiz && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-4xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">{selectedQuiz.title}</h3>
                <p className="text-sm text-gray-600 mt-1">Quiz Questions & Content</p>
              </div>
              <button 
                onClick={() => {
                  setSelectedQuiz(null);
                  setQuestions([]);
                }} 
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Quiz Details */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Time Limit:</span>
                    <div className="font-medium text-gray-900">{selectedQuiz.time_limit_minutes} minutes</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Passing Score:</span>
                    <div className="font-medium text-gray-900">{selectedQuiz.passing_score}%</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Max Attempts:</span>
                    <div className="font-medium text-gray-900">{selectedQuiz.max_attempts}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Status:</span>
                    <div className="font-medium text-gray-900">{selectedQuiz.status}</div>
                  </div>
                </div>
              </div>

              {/* Quiz Instructions (if any) */}
              {selectedQuiz.description && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Instructions</h4>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm text-gray-800">{selectedQuiz.description}</p>
                  </div>
                </div>
              )}

              {/* Quiz Questions Content */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-900">
                    Raw Quiz Content 
                    {selectedQuiz.instructions && (
                      <span className="text-xs text-gray-500 ml-2">
                        ({selectedQuiz.instructions.length} characters)
                      </span>
                    )}
                  </h4>
                  {selectedQuiz.instructions && selectedQuiz.instructions.trim().length > 0 ? (
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleReparseQuestions(selectedQuiz)}
                    >
                      🔄 Parse Questions
                    </Button>
                  ) : (
                    <span className="text-xs text-red-600">No content to parse</span>
                  )}
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 max-h-96 overflow-y-auto">
                  {selectedQuiz.instructions && selectedQuiz.instructions.trim() ? (
                    <pre className="whitespace-pre-wrap font-sans text-sm text-gray-800">
                      {selectedQuiz.instructions}
                    </pre>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p className="mb-2">❌ No quiz questions found</p>
                      <p className="text-xs">Click "Edit" and add questions in the large textarea</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Structured Questions Status */}
              <div className={`p-4 rounded-lg border ${
                questions.length > 0 
                  ? 'bg-green-50 border-green-200' 
                  : 'bg-yellow-50 border-yellow-200'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">
                      {questions.length > 0 
                        ? `✅ ${questions.length} structured questions found` 
                        : '⚠️ No structured questions yet'}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      {questions.length > 0 
                        ? 'Students can take this quiz interactively' 
                        : 'Click "Parse Questions" to create interactive quiz from the content above'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Questions List (if using structured questions) */}
              {questions.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Interactive Questions Preview</h4>
                  <p className="text-sm text-gray-600 mb-3">This is how students will see the quiz:</p>
                  <div className="space-y-4">
                    {questions.map((question, index) => (
                      <div key={question.id} className="bg-white border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <h5 className="font-medium text-gray-900">
                            {index + 1}. {question.question_text}
                          </h5>
                          <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-1 rounded">
                            {question.points} {question.points === 1 ? 'point' : 'points'}
                          </span>
                        </div>
                        
                        {question.options && question.options.length > 0 && (
                          <div className="ml-4 mt-3 space-y-2">
                            {question.options.map((option, optIndex) => (
                              <div 
                                key={option.id} 
                                className={`flex items-center p-2 rounded ${
                                  option.is_correct 
                                    ? 'bg-emerald-50 border border-emerald-200' 
                                    : 'bg-gray-50'
                                }`}
                              >
                                <span className="font-medium mr-2">
                                  {String.fromCharCode(65 + optIndex)}.
                                </span>
                                <span className="flex-1">{option.option_text}</span>
                                {option.is_correct && (
                                  <span className="text-emerald-600 text-sm font-medium">✅ Correct</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {question.explanation && (
                          <div className="mt-3 ml-4 p-3 bg-blue-50 border border-blue-200 rounded">
                            <p className="text-sm text-blue-900">
                              <span className="font-medium">Explanation:</span> {question.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-4">
                <Button 
                  variant="outline"
                  onClick={() => {
                    setSelectedQuiz(null);
                    setQuestions([]);
                  }}
                >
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

export default TeacherQuizzes;
