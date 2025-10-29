import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';

interface VideoInterfaceProps {
  isActive: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  isCompleted: boolean;
}

const VideoInterface: React.FC<VideoInterfaceProps> = ({
  isActive,
  isListening,
  isSpeaking,
  isProcessing,
  isCompleted
}) => {
  const webcamRef = useRef<Webcam>(null);
  const [hasPermission, setHasPermission] = useState(false);

  useEffect(() => {
    // Request camera permission
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: true })
        .then(() => setHasPermission(true))
        .catch(() => setHasPermission(false));
    }
  }, []);

  const getStatusIndicator = () => {
    if (isCompleted) return { emoji: '✅', text: 'Interview Completed', color: '#28a745' };
    if (isSpeaking) return { emoji: '🔊', text: 'AI is speaking...', color: '#007bff' };
    if (isProcessing) return { emoji: '⚙️', text: 'Processing...', color: '#ffc107' };
    if (isListening) return { emoji: '🎤', text: 'Listening...', color: '#28a745' };
    return { emoji: '⏸️', text: 'Ready', color: '#6c757d' };
  };

  const status = getStatusIndicator();

  return (
    <div className="video-interface">
      <div className="video-container">
        {/* AI Recruiter Avatar */}
        <div className="ai-avatar">
          <div className="avatar-circle">
            <div className="avatar-face">
              <div className="avatar-eyes">
                <div className="eye left-eye"></div>
                <div className="eye right-eye"></div>
              </div>
              <div className="avatar-mouth"></div>
            </div>
          </div>
          <div className="avatar-status">
            <span className="status-emoji">{status.emoji}</span>
            <span className="status-text">{status.text}</span>
          </div>
        </div>

        {/* Candidate Video */}
        <div className="candidate-video">
          {hasPermission ? (
            <Webcam
              ref={webcamRef}
              audio={false}
              video={true}
              width={200}
              height={150}
              className="webcam-feed"
            />
          ) : (
            <div className="no-camera">
              <div className="no-camera-icon">📹</div>
              <p>Camera not available</p>
            </div>
          )}
          <div className="candidate-label">You</div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="status-bar" style={{ backgroundColor: status.color }}>
        <div className="status-content">
          <span className="status-indicator">{status.emoji}</span>
          <span className="status-message">{status.text}</span>
        </div>
      </div>
    </div>
  );
};

export default VideoInterface;
