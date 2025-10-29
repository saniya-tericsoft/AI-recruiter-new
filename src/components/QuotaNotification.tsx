import React from 'react';

interface QuotaNotificationProps {
  isVisible: boolean;
  onClose: () => void;
}

const QuotaNotification: React.FC<QuotaNotificationProps> = ({ isVisible, onClose }) => {
  if (!isVisible) return null;

  return (
    <div className="quota-notification">
      <div className="quota-content">
        <div className="quota-icon">⚠️</div>
        <div className="quota-text">
          <h3>API Quota Exceeded</h3>
          <p>
            The Gemini API free tier quota has been exceeded (50 requests/day). 
            The interview will continue using pre-defined questions.
          </p>
          <p className="quota-note">
            <strong>Note:</strong> You can still complete the interview and receive 
            a comprehensive evaluation report.
          </p>
        </div>
        <button className="quota-close" onClick={onClose}>×</button>
      </div>
    </div>
  );
};

export default QuotaNotification;
