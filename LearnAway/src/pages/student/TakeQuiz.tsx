import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { studentSidebarLinks } from '@/lib/studentNavigation';
import toast from 'react-hot-toast';
import {
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowLeftIcon,
  DocumentTextIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';

interface QuizQuestion {
  id: string;
  question_text: string;
  question_type: string;
  order_index: number;
  points: number;
  options: QuizOption[];
}

interface QuizOption {
  id: string;
  option_text: string;
  is_correct: boolean;
}

interface Quiz {
  id: string;
  title: string;
  description: string;
  passing_score: number;
  time_limit_minutes: number;
  course_id: string;
  course: {
    title: string;
  };
}

interface Answer {
  question_id: string;
  selected_option_id: string;
}

// Shuffle array utility function (Fisher-Yates shuffle)
const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const TakeQuiz: React.FC = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    if (user && quizId) {
      loadQuizData();
    }
  }, [user, quizId]);

  useEffect(() => {
    if (quizStarted && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [quizStarted, timeLeft]);

  const loadQuizData = async () => {
    if (!user || !quizId) return;

    try {
      setLoading(true);

      // Load quiz details
      const { data: quizData, error: quizError } = await supabase
        .from('quizzes')
        .select(`
          *,
          course:courses!inner (
            title,
            id
          )
        `)
        .eq('id', quizId)
        .single();

      if (quizError) throw quizError;

      setQuiz({
        ...quizData,
        course: Array.isArray(quizData.course) ? quizData.course[0] : quizData.course,
      });

      // Load questions with options
      const { data: questionsData, error: questionsError } = await supabase
        .from('quiz_questions')
        .select(`
          id,
          question_text,
          question_type,
          order_index,
          points,
          options:quiz_question_options (
            id,
            option_text,
            is_correct
          )
        `)
        .eq('quiz_id', quizId)
        .order('order_index', { ascending: true });

      if (questionsError) throw questionsError;

      // Shuffle options for each question to randomize answer positions
      const questionsWithShuffledOptions = (questionsData || []).map((question) => ({
        ...question,
        options: shuffleArray(question.options || []),
      }));

      setQuestions(questionsWithShuffledOptions);
    } catch (error: any) {
      console.error('Error loading quiz:', error);
      toast.error('Failed to load quiz');
    } finally {
      setLoading(false);
    }
  };

  const startQuiz = () => {
    setQuizStarted(true);
    setStartTime(new Date());
    setTimeLeft(quiz!.time_limit_minutes * 60);
  };

  const handleAnswerSelect = (questionId: string, optionId: string) => {
    setAnswers((prev) => {
      const existing = prev.find((a) => a.question_id === questionId);
      if (existing) {
        return prev.map((a) =>
          a.question_id === questionId ? { ...a, selected_option_id: optionId } : a
        );
      }
      return [...prev, { question_id: questionId, selected_option_id: optionId }];
    });
  };

  const handleAutoSubmit = async () => {
    toast.error('Time is up! Submitting quiz...');
    await submitQuiz();
  };

  const submitQuiz = async () => {
    if (!user || !quiz || !quizId) return;

    try {
      setSubmitting(true);

      // Calculate score
      let correctAnswers = 0;
      let totalPoints = 0;
      let earnedPoints = 0;

      questions.forEach((question) => {
        totalPoints += question.points;
        const userAnswer = answers.find((a) => a.question_id === question.id);
        if (userAnswer) {
          const selectedOption = question.options.find(
            (opt) => opt.id === userAnswer.selected_option_id
          );
          if (selectedOption?.is_correct) {
            correctAnswers++;
            earnedPoints += question.points;
          }
        }
      });

      const percentage = totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : 0;
      const isPassed = percentage >= quiz.passing_score;

      // Calculate time taken in minutes
      const timeTaken = startTime 
        ? Math.round((new Date().getTime() - startTime.getTime()) / 60000)
        : quiz.time_limit_minutes;

      // Get the next attempt number for this student and quiz
      const { data: existingAttempts } = await supabase
        .from('quiz_attempts')
        .select('attempt_number')
        .eq('student_id', user.id)
        .eq('quiz_id', quizId)
        .order('attempt_number', { ascending: false })
        .limit(1);

      const attemptNumber = existingAttempts && existingAttempts.length > 0 
        ? existingAttempts[0].attempt_number + 1 
        : 1;

      // Prepare answers in the format for JSONB storage
      const answersData = answers.map((answer) => {
        const question = questions.find((q) => q.id === answer.question_id);
        const selectedOption = question?.options.find((opt) => opt.id === answer.selected_option_id);
        return {
          question_id: answer.question_id,
          selected_option_id: answer.selected_option_id,
          is_correct: selectedOption?.is_correct || false,
        };
      });

      // Save quiz attempt
      const { error: attemptError } = await supabase
        .from('quiz_attempts')
        .insert([
          {
            student_id: user.id,
            quiz_id: quizId,
            attempt_number: attemptNumber,
            score: earnedPoints,
            max_score: totalPoints,
            is_passed: isPassed,
            time_taken_minutes: timeTaken,
            completed_at: new Date().toISOString(),
            answers: answersData,
          },
        ])
        .select()
        .single();

      if (attemptError) {
        console.error('Attempt Error Details:', attemptError);
        console.error('Data being sent:', {
          student_id: user.id,
          quiz_id: quizId,
          attempt_number: attemptNumber,
          score: earnedPoints,
          max_score: totalPoints,
          is_passed: isPassed,
          time_taken_minutes: timeTaken,
          answers: answersData,
        });
        throw attemptError;
      }

      // No need to save to quiz_attempt_answers - answers are stored in JSONB field

      // No need to save to quiz_attempt_answers - answers are stored in JSONB field

      // Check if course is completed
      if (isPassed) {
        await checkCourseCompletion(quiz.course_id);
      }

      setResults({
        correctAnswers,
        totalQuestions: questions.length,
        earnedPoints,
        totalPoints,
        percentage: Math.round(percentage),
        passed: isPassed,
      });

      setQuizCompleted(true);

      if (isPassed) {
        toast.success('Congratulations! You passed! 🎉');
      } else {
        toast.error(`You need ${quiz.passing_score}% to pass. Try again!`);
      }
    } catch (error: any) {
      console.error('Error submitting quiz:', error);
      toast.error('Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const checkCourseCompletion = async (courseId: string) => {
    if (!user) return;

    try {
      // Get enrollment
      const { data: enrollment } = await supabase
        .from('enrollments')
        .select('id, progress_percentage')
        .eq('student_id', user.id)
        .eq('course_id', courseId)
        .eq('is_active', true)
        .single();

      if (!enrollment) return;

      // Check if all lessons are completed
      const { data: lessons } = await supabase
        .from('lessons')
        .select('id')
        .eq('course_id', courseId);

      const { count: completedLessons } = await supabase
        .from('lesson_progress')
        .select('id', { count: 'exact', head: true })
        .eq('student_id', user.id)
        .eq('is_completed', true)
        .in(
          'lesson_id',
          lessons?.map((l) => l.id) || []
        );

      // If 100% lessons completed, mark course as completed
      if (completedLessons === lessons?.length && enrollment.progress_percentage === 100) {
        await supabase
          .from('enrollments')
          .update({
            completed_at: new Date().toISOString(),
            // Keep is_active as true so students can still access the course
          })
          .eq('id', enrollment.id);

        toast.success('🎓 Course completed! Certificate available!');
      }
    } catch (error) {
      console.error('Error checking course completion:', error);
    }
  };

  const generateCertificate = () => {
    if (!user || !quiz || !results) return;

    // Navigate to certificate page
    navigate(`/student/certificate/${quiz.course_id}`);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="Loading Quiz...">
        <div className="animate-pulse space-y-6">
          <div className="h-48 bg-gray-200 rounded-lg"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!quiz) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="Quiz Not Found">
        <Card>
          <CardContent className="text-center py-12">
            <DocumentTextIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Quiz not found</h3>
            <Button onClick={() => navigate(-1)}>
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  // Results view
  if (quizCompleted && results) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title="Quiz Results">
        <div className="max-w-2xl mx-auto space-y-6">
          <Card className={`border-2 ${results.passed ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'}`}>
            <CardHeader className="text-center">
              {results.passed ? (
                <>
                  <CheckCircleIcon className="h-20 w-20 text-green-600 mx-auto mb-4" />
                  <CardTitle className="text-3xl text-green-900">Congratulations! 🎉</CardTitle>
                  <CardDescription className="text-green-700">You passed the quiz!</CardDescription>
                </>
              ) : (
                <>
                  <XCircleIcon className="h-20 w-20 text-red-600 mx-auto mb-4" />
                  <CardTitle className="text-3xl text-red-900">Keep Trying!</CardTitle>
                  <CardDescription className="text-red-700">You can retake this quiz</CardDescription>
                </>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="bg-white rounded-lg p-4">
                  <div className="text-3xl font-bold text-gray-900">{results.percentage}%</div>
                  <div className="text-sm text-gray-600">Your Score</div>
                </div>
                <div className="bg-white rounded-lg p-4">
                  <div className="text-3xl font-bold text-gray-900">{quiz.passing_score}%</div>
                  <div className="text-sm text-gray-600">Required</div>
                </div>
              </div>

              <div className="bg-white rounded-lg p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Correct Answers:</span>
                  <span className="font-semibold">
                    {results.correctAnswers} / {results.totalQuestions}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Points Earned:</span>
                  <span className="font-semibold">
                    {results.earnedPoints} / {results.totalPoints}
                  </span>
                </div>
              </div>

              <div className="flex space-x-3 pt-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => navigate(`/student/courses/${quiz.course_id}`)}
                >
                  <ArrowLeftIcon className="h-4 w-4 mr-2" />
                  Back to Course
                </Button>
                {results.passed ? (
                  <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={generateCertificate}>
                    <TrophyIcon className="h-4 w-4 mr-2" />
                    View Certificate
                  </Button>
                ) : (
                  <Button className="flex-1" onClick={() => window.location.reload()}>
                    Retake Quiz
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  // Quiz start screen
  if (!quizStarted) {
    return (
      <DashboardLayout sidebarLinks={studentSidebarLinks} title={quiz.title}>
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">{quiz.title}</CardTitle>
              <CardDescription>{quiz.course.title}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-gray-700">{quiz.description}</p>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center text-gray-600 mb-1">
                    <DocumentTextIcon className="h-5 w-5 mr-2" />
                    <span className="text-sm">Questions</span>
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{questions.length}</div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center text-gray-600 mb-1">
                    <ClockIcon className="h-5 w-5 mr-2" />
                    <span className="text-sm">Time Limit</span>
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{quiz.time_limit_minutes} min</div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center text-gray-600 mb-1">
                    <TrophyIcon className="h-5 w-5 mr-2" />
                    <span className="text-sm">Passing Score</span>
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{quiz.passing_score}%</div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center text-gray-600 mb-1">
                    <CheckCircleIcon className="h-5 w-5 mr-2" />
                    <span className="text-sm">Total Points</span>
                  </div>
                  <div className="text-2xl font-bold text-gray-900">
                    {questions.reduce((sum, q) => sum + q.points, 0)}
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-semibold text-yellow-900 mb-2">📋 Instructions:</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-yellow-800">
                  <li>You have {quiz.time_limit_minutes} minutes to complete the quiz</li>
                  <li>Once started, the timer cannot be paused</li>
                  <li>You need {quiz.passing_score}% to pass</li>
                  <li>Answer options are randomized for each student</li>
                  <li>You can retake the quiz if you don't pass</li>
                </ul>
              </div>

              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => navigate(`/student/courses/${quiz.course_id}`)}
                >
                  <ArrowLeftIcon className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button className="flex-1" onClick={startQuiz}>
                  Start Quiz
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  // Quiz taking view
  return (
    <DashboardLayout sidebarLinks={studentSidebarLinks} title={quiz.title}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Timer */}
        <Card className="border-emerald-500 sticky top-0 z-10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{quiz.title}</h3>
                <p className="text-sm text-gray-600">
                  Question {answers.length} of {questions.length} answered
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <div className={`flex items-center space-x-2 ${timeLeft < 60 ? 'text-red-600' : 'text-gray-900'}`}>
                  <ClockIcon className="h-6 w-6" />
                  <span className="text-2xl font-mono font-bold">{formatTime(timeLeft)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Questions */}
        <div className="space-y-6">
          {questions.map((question, index) => (
            <Card key={question.id}>
              <CardHeader>
                <CardTitle className="text-lg">
                  Question {index + 1} ({question.points} {question.points === 1 ? 'point' : 'points'})
                </CardTitle>
                <CardDescription className="text-base text-gray-900">
                  {question.question_text}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {question.options.map((option) => {
                  const isSelected =
                    answers.find((a) => a.question_id === question.id)?.selected_option_id === option.id;

                  return (
                    <button
                      key={option.id}
                      onClick={() => handleAnswerSelect(question.id, option.id)}
                      className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            isSelected ? 'border-emerald-500 bg-emerald-500' : 'border-gray-300'
                          }`}
                        >
                          {isSelected && <div className="w-2 h-2 bg-white rounded-full"></div>}
                        </div>
                        <span className="flex-1">{option.option_text}</span>
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Submit Button */}
        <Card className="sticky bottom-0 border-emerald-500">
          <CardContent className="p-4">
            <Button
              className="w-full"
              size="lg"
              onClick={submitQuiz}
              disabled={submitting || answers.length !== questions.length}
            >
              {submitting ? 'Submitting...' : `Submit Quiz (${answers.length}/${questions.length} answered)`}
            </Button>
            {answers.length !== questions.length && (
              <p className="text-sm text-center text-red-600 mt-2">
                Please answer all questions before submitting
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default TakeQuiz;
