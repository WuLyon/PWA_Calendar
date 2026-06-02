import { hasTimeExpression } from './timeExtractor';
import { eventIntentPattern, noteLeadPattern, noteQuestionPattern } from './rules/intentPatterns';

export type VoiceIntent = 'event' | 'note' | 'ambiguous';

export function classifyIntent(text: string): VoiceIntent {
  const trimmed = text.trim();
  if (!trimmed) return 'ambiguous';

  if (noteQuestionPattern.test(trimmed)) return 'note';
  if (eventIntentPattern.test(trimmed)) return 'event';
  if (hasTimeExpression(trimmed) && !noteLeadPattern.test(trimmed)) return 'event';
  if (noteLeadPattern.test(trimmed)) return 'note';

  return 'note';
}
