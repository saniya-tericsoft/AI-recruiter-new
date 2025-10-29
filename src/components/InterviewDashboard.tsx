import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { InterviewState } from '../types.js';
import { GeminiService } from '../services/geminiService.js';
import { SpeechService } from '../services/speechService.js';
import InterviewReport from './InterviewReport.js';
import VideoInterface from './VideoInterface.js';
import QuotaNotification from './QuotaNotification.js';

const InterviewDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const speechServiceRef = useRef<SpeechService | null>(null);
  const geminiServiceRef = useRef<GeminiService | null>(null);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [interviewState, setInterviewState] = useState<InterviewState>({
    isActive: false,
    isListening: false,
    isProcessing: false,
    isSpeaking: false,
    currentQuestion: '',
    questionCount: 0,
    correctAnswers: 0,
    askedQuestions: [],
    feedback: '',
    isCompleted: false,
  });

  const [jobParams, setJobParams] = useState({
    job_name: '',
    job_description: '',
    about_company: '',
  });

  const [finalFeedback, setFinalFeedback] = useState<{
    strengths?: string;
    weaknesses?: string;
    suitability?: string;
    motivation?: string;
    questionsAsked?: string[];
    answersGiven?: string[];
  }>({});

  const [showQuotaNotification, setShowQuotaNotification] = useState(false);

  useEffect(() => {
    // Initialize services
    speechServiceRef.current = new SpeechService();
    geminiServiceRef.current = new GeminiService();

    // Get job parameters from URL
    const job_name = searchParams.get('job_name') || '';
    const job_description = searchParams.get('job_description') || '';
    const about_company = searchParams.get('about_company') || '';

    console.log('Extracted job params:', { job_name, job_description, about_company });
    setJobParams({ job_name, job_description, about_company });

    // Start the interview with the extracted parameters
    startInterview({ job_name, job_description, about_company });

    return () => {
      if (speechServiceRef.current) {
        speechServiceRef.current.cleanup();
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
    };
  }, []);

  const startInterview = async (params?: { job_name: string; job_description: string; about_company: string }) => {
    if (!geminiServiceRef.current) return;

    const interviewParams = params || jobParams;
    console.log('Starting interview with jobParams:', interviewParams);
    setInterviewState(prev => ({ ...prev, isProcessing: true }));

    try {
      const response = await geminiServiceRef.current.initializeInterview(interviewParams);
      console.log('Received response:', response);
      
      // Check if API quota is exceeded
      if (geminiServiceRef.current.isQuotaExceeded()) {
        setShowQuotaNotification(true);
      }
      
      setInterviewState(prev => ({
        ...prev,
        isActive: true,
        isProcessing: false,
        currentQuestion: response.question || 'Let\'s begin the interview!',
        questionCount: 1,
      }));

      // Speak the first question
      if (speechServiceRef.current && response.question) {
        console.log('Speaking first question:', response.question);
        setInterviewState(prev => ({ ...prev, isSpeaking: true }));
        speechServiceRef.current.speak(response.question, () => {
          console.log('Finished speaking first question, starting to listen...');
          setInterviewState(prev => ({ ...prev, isSpeaking: false }));
          // Start listening after a short delay to ensure speech has finished
          setTimeout(() => {
            startListening();
          }, 500);
        });
      }
    } catch (error) {
      console.error('Error starting interview:', error);
      setInterviewState(prev => ({
        ...prev,
        isProcessing: false,
        currentQuestion: 'Welcome! Let\'s start with a simple question: Can you tell me about yourself?'
      }));
    }
  };

  const startListening = () => {
    if (!speechServiceRef.current) return;

    console.log('Starting listening...');
    setInterviewState(prev => ({ ...prev, isListening: true }));

    speechServiceRef.current.startListening(
      (text: string) => {
        console.log('Speech detected:', text);
        // Process the answer when speech is detected
        processAnswer(text);
      },
      () => {
        console.log('Speech recognition ended');
        // Called when speech recognition ends
        setInterviewState(prev => ({ ...prev, isListening: false }));

        // Set a timeout to detect silence - but don't auto-advance questions
        silenceTimeoutRef.current = setTimeout(() => {
          console.log('Silence timeout triggered - waiting for user to speak');
          // Don't auto-advance questions, just wait for user input
        }, 3000);
      }
    );
  };

  const processAnswer = async (answer: string) => {
    if (!geminiServiceRef.current) return;

    console.log('Processing answer:', answer);
    setInterviewState(prev => ({ ...prev, isProcessing: true, isListening: false }));

    // Clear any existing silence timeout
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
    }

    try {
      const response = await geminiServiceRef.current.processAnswer(
        answer,
        interviewState.questionCount,
        interviewState.correctAnswers
      );

      // Check if API quota is exceeded
      if (geminiServiceRef.current.isQuotaExceeded()) {
        setShowQuotaNotification(true);
      }

      if (response.isComplete) {
        // Interview completed
        console.log('Interview completed with response:', response);
        setInterviewState(prev => ({
          ...prev,
          isCompleted: true,
          isProcessing: false,
          feedback: response.feedback || 'Interview completed successfully!'
        }));

        console.log('Setting final feedback:', {
          strengths: response.strengths,
          weaknesses: response.weaknesses,
          suitability: response.suitability,
          motivation: response.motivation,
          questionsAsked: response.questionsAsked,
          answersGiven: response.answersGiven,
        });

        setFinalFeedback({
          strengths: response.strengths,
          weaknesses: response.weaknesses,
          suitability: response.suitability,
          motivation: response.motivation,
          questionsAsked: response.questionsAsked,
          answersGiven: response.answersGiven,
        });

        // Speak the final feedback
        if (speechServiceRef.current && response.feedback) {
          setInterviewState(prev => ({ ...prev, isSpeaking: true }));
          speechServiceRef.current.speak(response.feedback, () => {
            setInterviewState(prev => ({ ...prev, isSpeaking: false }));
          });
        }
      } else {
        // Continue with next question
        setInterviewState(prev => ({
          ...prev,
          currentQuestion: response.question || 'Thank you for your answer.',
          questionCount: prev.questionCount + 1,
          askedQuestions: [...prev.askedQuestions, response.question || ''],
          correctAnswers: response.feedback?.toLowerCase().includes('good') ||
            response.feedback?.toLowerCase().includes('excellent') ||
            response.feedback?.toLowerCase().includes('correct') ?
            prev.correctAnswers + 1 : prev.correctAnswers,
          isProcessing: false,
        }));

        // Speak acknowledgment first, then the next question
        if (speechServiceRef.current) {
          setInterviewState(prev => ({ ...prev, isSpeaking: true }));

          const acknowledgment = response.acknowledgment || `Answer for Question ${interviewState.questionCount} received. Let's move to the next question.`;
          const nextQuestion = response.question || 'Thank you for your answer.';

          console.log('Speaking acknowledgment:', acknowledgment);
          // Speak acknowledgment first
          speechServiceRef.current.speak(acknowledgment, () => {
            console.log('Speaking next question:', nextQuestion);
            // Then speak the next question
            speechServiceRef.current?.speak(nextQuestion, () => {
              console.log('Finished speaking, starting to listen...');
              setInterviewState(prev => ({ ...prev, isSpeaking: false }));
              // Start listening after a short delay to ensure speech has finished
              setTimeout(() => {
                startListening();
              }, 500);
            });
          });
        }
      }
    } catch (error) {
      console.error('Error processing answer:', error);
      setInterviewState(prev => ({ ...prev, isProcessing: false }));
    }
  };

  const handleNextQuestion = () => {
    if (interviewState.isCompleted || !interviewState.isActive) return;

    // Generate a generic follow-up question
    const followUpQuestions = [
      "Can you elaborate on that?",
      "That's interesting. Can you tell me more?",
      "How would you handle a challenging situation in this context?",
      "What would you do differently next time?",
      "Can you provide a specific example?"
    ];

    const randomQuestion = followUpQuestions[Math.floor(Math.random() * followUpQuestions.length)];

    setInterviewState(prev => ({
      ...prev,
      currentQuestion: randomQuestion,
      questionCount: prev.questionCount + 1,
    }));

    if (speechServiceRef.current) {
      setInterviewState(prev => ({ ...prev, isSpeaking: true }));
      speechServiceRef.current.speak(randomQuestion, () => {
        setInterviewState(prev => ({ ...prev, isSpeaking: false }));
        startListening();
      });
    }
  };

  const handleStopInterview = () => {
    if (speechServiceRef.current) {
      speechServiceRef.current.stopListening();
      speechServiceRef.current.stopSpeaking();
    }

    setInterviewState(prev => ({ ...prev, isActive: false, isCompleted: true }));
  };

  const handleRestartInterview = () => {
    navigate('/');
  };


  return (
    <div className="interview-dashboard">
      <QuotaNotification 
        isVisible={showQuotaNotification}
        onClose={() => setShowQuotaNotification(false)}
      />
      <div className="interview-header">
        <h1 className="interview-title">{jobParams.job_name} Interview</h1>
        <p className="interview-subtitle">
          Questions: {interviewState.questionCount}/25 |
          Correct Answers: {interviewState.correctAnswers}/10
        </p>
      </div>

      <div className="interview-content">
        <VideoInterface
          isActive={interviewState.isActive}
          isListening={interviewState.isListening}
          isSpeaking={interviewState.isSpeaking}
          isProcessing={interviewState.isProcessing}
          isCompleted={interviewState.isCompleted}
        />

        {interviewState.currentQuestion && (
          <div className="question-display">
            <p className="question-text">{interviewState.currentQuestion}</p>
            <p className="question-counter">
              Question {interviewState.questionCount} of 25
            </p>
          </div>
        )}

        {interviewState.isCompleted && finalFeedback && (
          <InterviewReport
            jobParams={jobParams}
            finalFeedback={finalFeedback}
            questionCount={interviewState.questionCount}
            correctAnswers={interviewState.correctAnswers}
          />
        )}

        <div className="controls">
          {!interviewState.isCompleted && (
            <>
              <button
                className="control-btn secondary"
                onClick={() => {
                  console.log('Manual next question clicked');
                  handleNextQuestion();
                }}
                disabled={interviewState.isProcessing || interviewState.isSpeaking}
              >
                Next Question (Manual)
              </button>
              <button
                className="control-btn danger"
                onClick={handleStopInterview}
              >
                Stop Interview
              </button>
            </>
          )}
          {interviewState.isCompleted && (
            <button
              className="control-btn primary"
              onClick={handleRestartInterview}
            >
              Start New Interview
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default InterviewDashboard;
