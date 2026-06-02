import { useMemo } from 'react';
import { parseVoiceInput } from '../services/parser';

export function useSpeechParse(text: string) {
  return useMemo(() => parseVoiceInput(text), [text]);
}
