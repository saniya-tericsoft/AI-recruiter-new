export interface Job {
  id: string;
  job_name: string;
  job_description: string;
  about_company: string;
  dashboard_url?: string;
}

export interface InterviewState {
  isActive: boolean;
  isListening: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;
  currentQuestion: string;
  questionCount: number;
  correctAnswers: number;
  askedQuestions: string[];
  feedback: string;
  isCompleted: boolean;
}

export interface GeminiResponse {
  question?: string;
  feedback?: string;
  isComplete?: boolean;
  strengths?: string;
  weaknesses?: string;
  suitability?: string;
  motivation?: string;
  acknowledgment?: string;
  questionsAsked?: string[];
  answersGiven?: string[];
}

export interface InterviewParams {
  job_name: string;
  job_description: string;
  about_company: string;
}
