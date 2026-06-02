import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type VoiceStatus = 'idle' | 'requesting' | 'listening' | 'processing' | 'error' | 'unsupported';

interface UseVoiceRecognitionOptions {
  lang?: string;
  timeoutSeconds?: number;
}

export function useVoiceRecognition({ lang = 'zh-CN', timeoutSeconds = 5 }: UseVoiceRecognitionOptions = {}) {
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const [status, setStatus] = useState<VoiceStatus>(() => (getSpeechRecognition() ? 'idle' : 'unsupported'));
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const supported = useMemo(() => Boolean(getSpeechRecognition()), []);

  const cleanupTimeout = useCallback(() => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    cleanupTimeout();
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setStatus((current) => (current === 'listening' ? 'processing' : current));
  }, [cleanupTimeout]);

  const start = useCallback(async () => {
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setStatus('unsupported');
      return;
    }

    setError(null);
    setTranscript('');
    setStatus('requesting');

    if (!window.isSecureContext) {
      setError('手机端语音输入需要 HTTPS，或通过 Android USB 调试打开 http://localhost。当前局域网 IP 地址不是安全来源。');
      setStatus('error');
      return;
    }

    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      const text = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? '')
        .join('');

      setTranscript(text);
      cleanupTimeout();
      timeoutRef.current = window.setTimeout(stop, timeoutSeconds * 1000);
    };

    recognition.onerror = (event) => {
      cleanupTimeout();
      setError(mapSpeechError(event.error));
      setStatus('error');
    };

    recognition.onend = () => {
      cleanupTimeout();
      setStatus((current) => (current === 'error' ? 'error' : 'processing'));
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setStatus('listening');
      timeoutRef.current = window.setTimeout(stop, timeoutSeconds * 1000);
    } catch (error) {
      cleanupTimeout();
      recognitionRef.current = null;
      setError(error instanceof DOMException ? mapSpeechError(error.name) : '录音启动失败，请重试。');
      setStatus('error');
    }
  }, [cleanupTimeout, lang, stop, timeoutSeconds]);

  const reset = useCallback(() => {
    cleanupTimeout();
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setTranscript('');
    setError(null);
    setStatus(supported ? 'idle' : 'unsupported');
  }, [cleanupTimeout, supported]);

  useEffect(() => {
    return () => {
      cleanupTimeout();
      recognitionRef.current?.abort();
    };
  }, [cleanupTimeout]);

  return {
    supported,
    status,
    transcript,
    error,
    start,
    stop,
    reset
  };
}

function getSpeechRecognition(): SpeechRecognitionConstructor | undefined {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

function mapSpeechError(error: string): string {
  if (error === 'aborted' || error === 'AbortError') {
    return '录音被浏览器中断。';
  }

  if (error === 'not-allowed' || error === 'NotAllowedError') {
    return '语音权限被浏览器拒绝。手机访问局域网 IP 时请改用 HTTPS，或通过 Android USB 调试打开 http://localhost。';
  }

  if (error === 'audio-capture' || error === 'NotFoundError') {
    return '没有检测到可用麦克风。';
  }

  if (error === 'network') {
    return '语音识别服务暂时不可用，请检查网络后重试。';
  }

  if (error === 'no-speech') {
    return '没有识别到语音，可以重试或直接手动输入。';
  }

  return error || '录音失败，请重试。';
}
