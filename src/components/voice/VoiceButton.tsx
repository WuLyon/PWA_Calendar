import { Mic } from 'lucide-react';

interface VoiceButtonProps {
  onClick: () => void;
  listening?: boolean;
}

export function VoiceButton({ onClick, listening = false }: VoiceButtonProps) {
  return (
    <button className={`voice-fab ${listening ? 'is-listening' : ''}`} type="button" onClick={onClick} aria-label="语音输入">
      <Mic size={26} />
    </button>
  );
}
