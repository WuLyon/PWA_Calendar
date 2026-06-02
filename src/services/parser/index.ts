import type { ParsedVoiceInput } from '../../types/domain';
import { cleanEventTitle, createParsedNote, extractLocation } from './entityExtractor';
import { classifyIntent } from './intentClassifier';
import { extractDateTime, hasTimeExpression } from './timeExtractor';

export function parseVoiceInput(text: string, now = new Date()): ParsedVoiceInput {
  const normalized = text.replace(/\s+/g, '').trim();
  if (!normalized) {
    return createParsedNote('', 0);
  }

  const intent = classifyIntent(normalized);
  if (intent === 'note') {
    return createParsedNote(normalized, hasTimeExpression(normalized) ? 0.56 : 0.78);
  }

  const extracted = extractDateTime(normalized, now);
  const location = extractLocation(normalized);
  const title = cleanEventTitle(normalized, extracted.matchedText, location);

  return {
    type: 'event',
    title,
    startDate: extracted.startDate,
    startTime: extracted.startTime,
    endTime: extracted.endTime,
    duration: extracted.duration ?? 60,
    location,
    description: normalized,
    reminder: /提醒/.test(normalized) ? 15 : undefined,
    color: 'blue',
    confidence: extracted.startTime ? 0.86 : 0.62,
    rawText: normalized
  };
}
