import { useCallback, useEffect, useRef, useState } from 'react';

interface BrowserSpeechResultEvent {
  results: {
    length: number;
    [index: number]: {
      0: { transcript: string };
      isFinal: boolean;
    };
  };
}

interface BrowserSpeechErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechResultEvent) => void) | null;
  onerror: ((event: BrowserSpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function useVoiceSearch(onTranscript: (text: string) => void) {
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isSupported] = useState(() => Boolean(getSpeechRecognitionCtor()));

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }
    };
  }, []);

  const toggleListening = useCallback(() => {
    setVoiceError(null);

    if (isListening) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('البحث الصوتي غير مدعوم في هذا المتصفح، يمكنك الكتابة في خانة البحث.');
      return;
    }

    const recognition = new Ctor();
    recognitionRef.current = recognition;
    recognition.lang = 'ar-EG';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceError(null);
    };

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i += 1) {
        combined += `${event.results[i][0].transcript} `;
      }
      const cleaned = combined.trim();
      if (cleaned) {
        onTranscriptRef.current(cleaned);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setVoiceError('يرجى السماح باستخدام الميكروفون لتشغيل البحث الصوتي.');
      } else if (event.error === 'no-speech') {
        setVoiceError('لم يُلتقط صوت واضح، حاول التحدث مرة أخرى.');
      } else if (event.error === 'aborted') {
        // User stopped manually
      } else {
        setVoiceError('تعذر تشغيل البحث الصوتي حالياً، يمكنك الكتابة مباشرة.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError('تعذر بدء البحث الصوتي حالياً.');
    }
  }, [isListening, stopListening]);

  return {
    isSupported,
    isListening,
    voiceError,
    setVoiceError,
    toggleListening,
    stopListening,
  };
}
