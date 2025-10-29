import React from 'react';

interface InterviewReportProps {
  jobParams: {
    job_name: string;
    job_description: string;
    about_company: string;
  };
  finalFeedback: {
    strengths?: string;
    weaknesses?: string;
    suitability?: string;
    motivation?: string;
    questionsAsked?: string[];
    answersGiven?: string[];
  };
  questionCount: number;
  correctAnswers: number;
}

const InterviewReport: React.FC<InterviewReportProps> = ({
  jobParams,
  finalFeedback,
  questionCount,
  correctAnswers
}) => {
  return (
    <div className="interview-report">
      <div className="report-header">
        <h2 className="report-title">Interview Report</h2>
        <div className="job-info">
          <h3>Position: {jobParams.job_name}</h3>
          <p><strong>Company:</strong> {jobParams.about_company}</p>
          <p><strong>Job Description:</strong> {jobParams.job_description}</p>
        </div>
        <div className="interview-stats">
          <div className="stat-item">
            <span className="stat-label">Questions Asked:</span>
            <span className="stat-value">{questionCount}/25</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Strong Answers:</span>
            <span className="stat-value">{correctAnswers}/10</span>
          </div>
        </div>
      </div>

      <div className="report-content">
        {/* Q&A Section */}
        {finalFeedback.questionsAsked && finalFeedback.answersGiven && (
          <div className="qa-section">
            <h3 className="section-title">Questions & Answers</h3>
            <div className="qa-list">
              {finalFeedback.questionsAsked.map((question, index) => (
                <div key={index} className="qa-item">
                  <div className="question-item">
                    <span className="qa-label">Question {index + 1}:</span>
                    <p className="question-text">{question}</p>
                  </div>
                  {finalFeedback.answersGiven[index] && (
                    <div className="answer-item">
                      <span className="qa-label">Answer:</span>
                      <p className="answer-text">{finalFeedback.answersGiven[index]}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Evaluation Section */}
        <div className="evaluation-section">
          <h3 className="section-title">Evaluation Summary</h3>
          
          {finalFeedback.strengths && (
            <div className="evaluation-item strengths">
              <h4 className="evaluation-label">Strengths</h4>
              <p className="evaluation-text">{finalFeedback.strengths}</p>
            </div>
          )}

          {finalFeedback.weaknesses && (
            <div className="evaluation-item weaknesses">
              <h4 className="evaluation-label">Areas for Improvement</h4>
              <p className="evaluation-text">{finalFeedback.weaknesses}</p>
            </div>
          )}

          {finalFeedback.suitability && (
            <div className="evaluation-item suitability">
              <h4 className="evaluation-label">Overall Suitability</h4>
              <p className="evaluation-text">{finalFeedback.suitability}</p>
            </div>
          )}

          {finalFeedback.motivation && (
            <div className="evaluation-item motivation">
              <h4 className="evaluation-label">Final Message</h4>
              <p className="evaluation-text">{finalFeedback.motivation}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InterviewReport;
