import { Mic, Square } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '../common/Modal';
import { ParsedPreview } from './ParsedPreview';
import { Waveform } from './Waveform';
import { useSpeechParse } from '../../hooks/useSpeechParse';
import { useVoiceRecognition } from '../../hooks/useVoiceRecognition';
import { useAppStore } from '../../stores/appStore';

interface VoicePanelProps {
  open: boolean;
  onClose: () => void;
}

export function VoicePanel({ open, onClose }: VoicePanelProps) {
  const settings = useAppStore((state) => state.settings);
  const createEventFromVoice = useAppStore((state) => state.createEventFromVoice);
  const createNoteFromVoice = useAppStore((state) => state.createNoteFromVoice);
  const lang = settings.language === 'system' ? 'zh-CN' : settings.language;
  const voice = useVoiceRecognition({ lang, timeoutSeconds: settings.voiceTimeoutSeconds });
  const { error, reset, start, status, stop, supported, transcript } = voice;
  const [manualText, setManualText] = useState('');
  const parsed = useSpeechParse(manualText);
  const statusText = useMemo(() => {
    if (status === 'unsupported') return '当前浏览器不支持语音输入';
    if (status === 'requesting') return '正在请求麦克风权限';
    if (status === 'listening') return '正在聆听';
    if (status === 'processing') return '识别完成';
    if (status === 'error') return error ?? '录音失败，请重试';
    return '点击开始录音';
  }, [error, status]);

  useEffect(() => {
    if (!open) return;
    setManualText('');
    reset();
  }, [open, reset]);

  useEffect(() => {
    if (transcript) setManualText(transcript);
  }, [transcript]);

  async function confirm() {
    if (!manualText.trim()) return;
    if (parsed.type === 'event') {
      await createEventFromVoice(parsed);
    } else {
      await createNoteFromVoice(parsed);
    }
    reset();
    onClose();
  }

  function close() {
    reset();
    onClose();
  }

  return (
    <Modal
      open={open}
      title="语音输入"
      onClose={close}
      footer={
        <>
          <button className="button ghost" type="button" onClick={close}>
            取消
          </button>
          <button className="button primary" type="button" onClick={confirm} disabled={!manualText.trim()}>
            确认创建
          </button>
        </>
      }
    >
      <div className="voice-panel">
        <div className={`voice-orb ${status === 'listening' ? 'is-listening' : ''}`}>
          <Mic size={34} />
        </div>
        <p className="voice-status">{statusText}</p>
        {status === 'listening' && <Waveform />}

        <label className="field full">
          <span>识别文本</span>
          <textarea value={manualText} rows={4} onChange={(event) => setManualText(event.target.value)} placeholder="也可以手动输入一句自然语言" />
        </label>

        <ParsedPreview parsed={parsed} />

        <div className="button-row centered">
          {status === 'listening' ? (
            <button className="button ghost" type="button" onClick={stop}>
              <Square size={16} />
              停止
            </button>
          ) : (
            <button className="button ghost" type="button" onClick={() => void start()} disabled={!supported}>
              <Mic size={16} />
              {status === 'idle' ? '开始录音' : '重新录音'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
