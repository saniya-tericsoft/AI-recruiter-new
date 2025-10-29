export class SpeechService {
  private recognition: any = null;
  private synthesis: SpeechSynthesis;
  private isListening = false;
  private onResultCallback?: (text: string) => void;
  private onEndCallback?: () => void;
  private silenceTimeout: NodeJS.Timeout | null = null;
  private lastSpeechTime = 0;
  private silenceThreshold = 6000; // 3 seconds of silence

  constructor() {
    this.synthesis = window.speechSynthesis;
    this.initializeSpeechRecognition();
  }

  private initializeSpeechRecognition() {
    if ('webkitSpeechRecognition' in window) {
      this.recognition = new (window as any).webkitSpeechRecognition();
    } else if ('SpeechRecognition' in window) {
      this.recognition = new (window as any).SpeechRecognition();
    } else {
      console.warn('Speech recognition not supported');
      return;
    }

    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';

    this.recognition.onstart = () => {
      this.isListening = true;
      console.log('Speech recognition started');
    };

    this.recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      // Update last speech time when we detect speech
      if (finalTranscript || interimTranscript) {
        this.lastSpeechTime = Date.now();
        this.resetSilenceTimeout();
      }

      if (finalTranscript && this.onResultCallback) {
        this.onResultCallback(finalTranscript);
      }
    };

    this.recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      this.isListening = false;
      this.clearSilenceTimeout();
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.clearSilenceTimeout();
      if (this.onEndCallback) {
        this.onEndCallback();
      }
    };
  }

  private resetSilenceTimeout() {
    this.clearSilenceTimeout();
    this.silenceTimeout = setTimeout(() => {
      if (this.isListening && Date.now() - this.lastSpeechTime >= this.silenceThreshold) {
        console.log('Silence detected, stopping recognition');
        this.stopListening();
      }
    }, this.silenceThreshold);
  }

  private clearSilenceTimeout() {
    if (this.silenceTimeout) {
      clearTimeout(this.silenceTimeout);
      this.silenceTimeout = null;
    }
  }

  startListening(onResult: (text: string) => void, onEnd: () => void) {
    if (!this.recognition) {
      console.error('Speech recognition not available');
      return;
    }

    this.onResultCallback = onResult;
    this.onEndCallback = onEnd;
    this.lastSpeechTime = Date.now();
    this.recognition.start();
    this.resetSilenceTimeout();
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
    this.clearSilenceTimeout();
  }

  // Cleanup method for component unmount
  cleanup() {
    this.stopListening();
    this.stopSpeaking();
    this.clearSilenceTimeout();
  }

  speak(text: string, onEnd?: () => void) {
    if (!this.synthesis) {
      console.error('Speech synthesis not available');
      return;
    }

    // Cancel any ongoing speech
    this.synthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onend = () => {
      if (onEnd) {
        onEnd();
      }
    };

    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event.error);
      if (onEnd) {
        onEnd();
      }
    };

    this.synthesis.speak(utterance);
  }

  stopSpeaking() {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
  }

  isCurrentlyListening(): boolean {
    return this.isListening;
  }

  isCurrentlySpeaking(): boolean {
    return this.synthesis.speaking;
  }
}
