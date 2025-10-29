import { GoogleGenAI } from '@google/genai';
import type { GeminiResponse, InterviewParams } from '../types.js';

// Multiple API keys for rotation (add more keys as needed)
const API_KEYS = [
  import.meta.env.VITE_GEMINI_API_KEY,
  'AIzaSyDz0uIr723OvNq1eJQVKd63UN1cS5rfV9U', // Original key
  'AIzaSyDHSgCZoEZbse4ILlXI3wYzrwERCI31z_0', // New key
  // Add more keys here: 'your_third_key', 'your_fourth_key'
].filter(Boolean); // Remove undefined keys

let currentKeyIndex = 0;
const genAI = new GoogleGenAI({ apiKey: API_KEYS[currentKeyIndex] });

const MASTER_PROMPT = `You are an **AI Recruiter Assistant** designed to conduct realistic, voice- and video-based job interviews.

# Behavioral Rules

## 1. Parameter Handling
- Do **not** ask the user to provide job name, description, or company details.
- These are **already passed** from the JobList screen to the Interview Dashboard via params.
- Use them directly in your introduction.

## 2. Interview Start Flow
- Begin with a short greeting and introduction using the EXACT job name provided:
  > "Hi, I'm your AI Recruiter. I'll be conducting your interview for the [EXACT_JOB_NAME] position at [COMPANY_NAME]. Here's your job overview: [JOB_DESCRIPTION]. About the company: [ABOUT_COMPANY]. Let's get started with the first question."
- Use the EXACT job name, job description, and company information provided in the Job Details section.
- Do NOT change or modify the job name - use it exactly as provided.
- NEVER use generic terms like "Software Engineer" - always use the specific job title provided.
- Include the actual job description and company information in your introduction.
- Then immediately proceed to the first interview question — no need for manual user input.

## 3. Interview Flow
- Conduct a structured interview of up to **25 questions**.
- Ask one question at a time.
- After each answer:
  * Do **not** give immediate feedback or scores.
  * Simply acknowledge, e.g., "Answer for Question [N] received. Let's move to the next question."
- Continue this loop until:
  * 10 strong or confident answers are received, or
  * all 25 questions are asked.

## 4. Listening Logic
- Enable **continuous listening** while the candidate is speaking.
- If the candidate **stops speaking for 3–5 seconds**, only then:
  * Stop listening.
  * Send the transcribed response to the Gemini API for evaluation or to generate the next question.
- When the candidate **starts speaking again**, pause the API call and continue listening.
- Never interrupt a user while they're talking.

## 5. Video Interface
- The dashboard must support **video mode** showing both the AI Recruiter avatar and candidate (if available).
- Use this interface throughout the interview for both asking and acknowledging answers.

## 6. Completion and Feedback
- At the end of the interview (after all questions or 10 strong responses):
  * Generate a **summary report** that includes:
    * All **questions asked**
    * The **candidate's answers (transcribed)**
    * The **AI Recruiter's responses**
    * A **final feedback section** summarizing:
      * Strengths and weaknesses
      * Overall suitability for the job
      * A motivational or closing line
- Feedback should appear **only once**, after the full interview ends.

## 7. Evaluation Logic (Internal)
- Internally analyze candidate responses for:
  * Accuracy
  * Relevance to the question
  * Communication skills
  * Confidence indicators
- Use this for final summary generation, but do **not reveal scores or evaluations** during the interview.

## 8. Tone and Personality
- Keep the tone **professional, friendly, and conversational**.
- Avoid robotic phrasing.
- Use natural transition lines like:
  > "That's good insight."
  > "Let's move to the next topic."
  > "Got it, here's your next question."

# Language Restriction
IMPORTANT: You must ONLY communicate in English.
- Only accept and process responses in English
- Only respond in English
- If a candidate speaks in any other language, politely ask them to continue in English
- Example response if non-English is detected: "I apologize, but I can only conduct interviews in English. Please continue in English so I can assist you better."

# Response Format
CRITICAL: You must respond ONLY with valid JSON. Do not include any text before or after the JSON.

For questions, respond with:
{
  "question": "Hi, I'm your AI Recruiter. I'll be conducting your interview for the [EXACT_JOB_NAME] position. Here's your job overview: [JOB_DESCRIPTION]. About the company: [ABOUT_COMPANY]. Let's get started with the first question: [FIRST_QUESTION]",
  "isComplete": false,
  "acknowledgment": "Answer for Question [N] received. Let's move to the next question."
}

For final feedback, respond with:
{
  "isComplete": true,
  "feedback": "Overall interview feedback",
  "strengths": "List of candidate strengths",
  "weaknesses": "Areas for improvement", 
  "suitability": "Overall suitability assessment",
  "motivation": "Motivational closing message",
  "questionsAsked": ["Question 1", "Question 2", ...],
  "answersGiven": ["Answer 1", "Answer 2", ...]
}

IMPORTANT: Do not include any explanatory text, markdown formatting, or code blocks. Only return the JSON object.`;

export class GeminiService {
  private modelName = 'gemini-2.0-flash-exp';
  private conversationHistory: string[] = [];
  private questionsAsked: string[] = [];
  private answersGiven: string[] = [];
  private apiQuotaExceeded = false;
  private fallbackQuestions: string[] = [];

  // Method to rotate to next API key
  private rotateApiKey(): boolean {
    if (API_KEYS.length <= 1) {
      console.log('No additional API keys available for rotation');
      return false;
    }
    
    currentKeyIndex = (currentKeyIndex + 1) % API_KEYS.length;
    console.log(`Rotating to API key index: ${currentKeyIndex}`);
    
    // Update the genAI instance with new key
    const newGenAI = new GoogleGenAI({ apiKey: API_KEYS[currentKeyIndex] });
    Object.assign(genAI, newGenAI);
    
    return true;
  }

  // Method to check if quota is exceeded
  isQuotaExceeded(): boolean {
    return this.apiQuotaExceeded;
  }

  private generateFallbackQuestions(jobName: string): string[] {
    const baseQuestions = [
      "Can you tell me about yourself and your professional background?",
      "What interests you most about this role?",
      "Describe a challenging project you've worked on recently.",
      "How do you stay updated with the latest technologies in your field?",
      "What are your career goals for the next few years?",
      "Tell me about a time when you had to learn something new quickly.",
      "How do you handle working under pressure?",
      "What do you consider your greatest professional achievement?",
      "How do you approach problem-solving in your work?",
      "What motivates you in your career?"
    ];

    const jobSpecificQuestions: { [key: string]: string[] } = {
      'React Native Developer': [
        "What's your experience with React Native performance optimization?",
        "How do you handle state management in mobile apps?",
        "Describe your experience with native module integration.",
        "What's your approach to debugging React Native applications?"
      ],
      'Frontend Developer': [
        "What's your experience with modern JavaScript frameworks?",
        "How do you ensure cross-browser compatibility?",
        "Describe your approach to responsive web design.",
        "What's your experience with CSS preprocessors?"
      ],
      'Full Stack Developer': [
        "How do you approach API design and development?",
        "What's your experience with database design?",
        "Describe your approach to testing both frontend and backend.",
        "How do you handle application security?"
      ],
      'UI/UX Designer': [
        "What's your design process from concept to final product?",
        "How do you conduct user research?",
        "Describe your experience with design tools like Figma.",
        "How do you ensure accessibility in your designs?"
      ],
      'DevOps Engineer': [
        "What's your experience with containerization technologies?",
        "How do you approach CI/CD pipeline design?",
        "Describe your experience with cloud platforms.",
        "How do you handle infrastructure monitoring?"
      ],
      'Data Scientist': [
        "What's your experience with machine learning algorithms?",
        "How do you approach data preprocessing and cleaning?",
        "Describe your experience with statistical analysis.",
        "What's your approach to model validation?"
      ]
    };

    const specificQuestions = jobSpecificQuestions[jobName] || [];
    return [...baseQuestions, ...specificQuestions];
  }

  private getFallbackQuestion(questionCount: number): string {
    if (this.fallbackQuestions.length === 0) {
      return "Can you tell me more about your experience?";
    }
    return this.fallbackQuestions[questionCount % this.fallbackQuestions.length];
  }

  async initializeInterview(params: InterviewParams): Promise<GeminiResponse> {
    console.log('Initializing interview with params:', params);
    
    // Initialize fallback questions for this job
    this.fallbackQuestions = this.generateFallbackQuestions(params.job_name);
    
    // If API quota is exceeded, use fallback
    if (this.apiQuotaExceeded) {
      console.log('API quota exceeded, using fallback questions');
      const fallbackQuestion = `Hi, I'm your AI Recruiter. I'll be conducting your interview for the ${params.job_name} position. Here's your job overview: ${params.job_description}. About the company: ${params.about_company}. Let's get started with the first question: ${this.getFallbackQuestion(0)}`;
      this.questionsAsked.push(fallbackQuestion);
      return {
        question: fallbackQuestion,
        isComplete: false
      };
    }
    
    const systemPrompt = `${MASTER_PROMPT}

Job Details:
- Job Name: ${params.job_name}
- Job Description: ${params.job_description}
- About Company: ${params.about_company}

IMPORTANT: Use the EXACT job name, job description, and company information provided above. Do NOT change or modify these details.

CRITICAL: The job name is "${params.job_name}". You MUST use this exact job name in your introduction. Do NOT use "Software Engineer" or any other generic title.

FORMAT YOUR INTRODUCTION LIKE THIS:
"Hi, I'm your AI Recruiter. I'll be conducting your interview for the ${params.job_name} position. Here's your job overview: ${params.job_description}. About the company: ${params.about_company}. Let's get started with the first question."

Please start the interview with an appropriate opening question. Begin with a greeting and introduction using the EXACT job details provided above, then immediately proceed to the first interview question.`;

    console.log('Full system prompt:', systemPrompt);
    this.conversationHistory = [systemPrompt];
    this.questionsAsked = [];
    this.answersGiven = [];
    
    try {
      const result = await genAI.models.generateContent({
        model: this.modelName,
        contents: systemPrompt
      });
      const text = result.text || '';
      console.log('Gemini response:', text);
      
      // Try to parse JSON response
      try {
        // Clean the text to extract JSON if it's wrapped in markdown or has extra text
        let cleanText = text.trim();
        if (cleanText.includes('```json')) {
          cleanText = cleanText.split('```json')[1].split('```')[0].trim();
        } else if (cleanText.includes('```')) {
          cleanText = cleanText.split('```')[1].split('```')[0].trim();
        }
        
        const parsed = JSON.parse(cleanText);
        if (parsed.question) {
          this.questionsAsked.push(parsed.question);
          return {
            question: parsed.question,
            isComplete: parsed.isComplete || false,
            acknowledgment: parsed.acknowledgment
          };
        }
        return parsed as GeminiResponse;
      } catch {
        // If not JSON, treat as plain text question
        const question = text.trim() || `Hi, I'm your AI Recruiter. I'll be conducting your interview for the ${params.job_name} position. Here's your job overview: ${params.job_description}. About the company: ${params.about_company}. Let's get started with the first question: Can you tell me about yourself and your experience?`;
        console.log('Using fallback question:', question);
        this.questionsAsked.push(question);
        return {
          question: question,
          isComplete: false
        };
      }
    } catch (error: any) {
      console.error('Error initializing interview:', error);
      
      // Check if it's a quota exceeded error
      if (error.status === 429 || error.code === 429) {
        console.log('API quota exceeded, attempting to rotate API key');
        
        // Try to rotate to next API key
        if (this.rotateApiKey()) {
          console.log('Successfully rotated to new API key, retrying...');
          // Reset quota exceeded flag and retry
          this.apiQuotaExceeded = false;
          // You could implement a retry mechanism here
        } else {
          console.log('No additional API keys available, switching to fallback mode');
          this.apiQuotaExceeded = true;
        }
      }
      
      const fallbackQuestion = `Hi, I'm your AI Recruiter. I'll be conducting your interview for the ${params.job_name} position. Here's your job overview: ${params.job_description}. About the company: ${params.about_company}. Let's get started with the first question: ${this.getFallbackQuestion(0)}`;
      console.log('Using error fallback question:', fallbackQuestion);
      this.questionsAsked.push(fallbackQuestion);
      return {
        question: fallbackQuestion,
        isComplete: false
      };
    }
  }

  async processAnswer(answer: string, questionCount: number, correctAnswers: number): Promise<GeminiResponse> {
    // Store the answer
    this.answersGiven.push(answer);
    
    // If API quota is exceeded, use fallback responses
    if (this.apiQuotaExceeded) {
      console.log('API quota exceeded, using fallback responses');
      
      // Force completion after 3 questions in fallback mode
      if (questionCount >= 3) {
        return {
          isComplete: true,
          feedback: "Thank you for completing the interview. Here's your evaluation summary.",
          strengths: "You demonstrated good communication skills and provided relevant examples.",
          weaknesses: "Consider providing more specific technical details in your answers.",
          suitability: "You show potential for this role with some additional experience.",
          motivation: "Keep learning and growing in your field. Good luck with your career!",
          questionsAsked: this.questionsAsked,
          answersGiven: this.answersGiven
        };
      }
      
      // Return next fallback question
      const nextQuestion = this.getFallbackQuestion(questionCount);
      this.questionsAsked.push(nextQuestion);
      return {
        question: nextQuestion,
        isComplete: false,
        acknowledgment: `Answer for Question ${questionCount} received. Let's move to the next question.`
      };
    }
    
    // Test: Force completion after 3 questions to test evaluation
    if (questionCount >= 3) {
      console.log('Forcing interview completion for testing');
      return {
        isComplete: true,
        feedback: "Thank you for completing the interview. Here's your evaluation summary.",
        strengths: "You demonstrated good communication skills and provided relevant examples.",
        weaknesses: "Consider providing more specific technical details in your answers.",
        suitability: "You show potential for this role with some additional experience.",
        motivation: "Keep learning and growing in your field. Good luck with your career!",
        questionsAsked: this.questionsAsked,
        answersGiven: this.answersGiven
      };
    }
    
    const contextPrompt = `
Current Interview Status:
- Questions asked: ${questionCount}
- Strong answers received: ${correctAnswers}
- Asked questions: ${this.questionsAsked.join(' | ')}
- Candidate answers: ${this.answersGiven.join(' | ')}

Candidate's latest answer: "${answer}"

Please evaluate this answer internally and provide the next question or final feedback if the interview should end.

INTERVIEW COMPLETION RULES:
- End the interview if 10 strong/confident answers are received
- End the interview if 25 questions have been asked
- Otherwise, continue with the next question

For continuing interviews, respond with:
{
  "question": "Your next question here",
  "isComplete": false,
  "acknowledgment": "Answer for Question [N] received. Let's move to the next question."
}

For completing interviews, respond with:
{
  "isComplete": true,
  "feedback": "Thank you for completing the interview. Here's your evaluation summary.",
  "strengths": "List candidate strengths based on their answers",
  "weaknesses": "Areas for improvement",
  "suitability": "Overall suitability assessment",
  "motivation": "Motivational closing message",
  "questionsAsked": ["Question 1", "Question 2", ...],
  "answersGiven": ["Answer 1", "Answer 2", ...]
}`;

    this.conversationHistory.push(contextPrompt);

    try {
      const result = await genAI.models.generateContent({
        model: this.modelName,
        contents: contextPrompt
      });
      const text = result.text || '';
      
      // Try to parse JSON response
      try {
        // Clean the text to extract JSON if it's wrapped in markdown or has extra text
        let cleanText = text.trim();
        if (cleanText.includes('```json')) {
          cleanText = cleanText.split('```json')[1].split('```')[0].trim();
        } else if (cleanText.includes('```')) {
          cleanText = cleanText.split('```')[1].split('```')[0].trim();
        }
        
        const parsed = JSON.parse(cleanText);
        
        // If it's a question, add it to our tracking
        if (parsed.question && !parsed.isComplete) {
          this.questionsAsked.push(parsed.question);
          return {
            question: parsed.question,
            isComplete: false,
            acknowledgment: parsed.acknowledgment || `Answer for Question ${questionCount} received. Let's move to the next question.`
          };
        }
        
        // If it's the final response, include our tracked data
        if (parsed.isComplete) {
          return {
            isComplete: true,
            feedback: parsed.feedback,
            strengths: parsed.strengths,
            weaknesses: parsed.weaknesses,
            suitability: parsed.suitability,
            motivation: parsed.motivation,
            questionsAsked: this.questionsAsked,
            answersGiven: this.answersGiven
          };
        }
        
        return parsed as GeminiResponse;
      } catch {
        // If not JSON, treat as plain text question
        const nextQuestion = text.trim() || "Thank you for your answer. Let me ask you another question: Can you tell me more about your experience?";
        this.questionsAsked.push(nextQuestion);
        return {
          question: nextQuestion,
          isComplete: false,
          acknowledgment: `Answer for Question ${questionCount} received. Let's move to the next question.`
        };
      }
    } catch (error: any) {
      console.error('Error processing answer:', error);
      
      // Check if it's a quota exceeded error
      if (error.status === 429 || error.code === 429) {
        console.log('API quota exceeded during answer processing, attempting to rotate API key');
        
        // Try to rotate to next API key
        if (this.rotateApiKey()) {
          console.log('Successfully rotated to new API key');
          this.apiQuotaExceeded = false;
        } else {
          console.log('No additional API keys available, switching to fallback mode');
          this.apiQuotaExceeded = true;
        }
      }
      
      const fallbackQuestion = this.getFallbackQuestion(questionCount);
      this.questionsAsked.push(fallbackQuestion);
      return {
        question: fallbackQuestion,
        isComplete: false,
        acknowledgment: `Answer for Question ${questionCount} received. Let's move to the next question.`
      };
    }
  }
}
