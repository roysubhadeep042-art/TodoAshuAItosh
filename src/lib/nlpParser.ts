import * as chrono from 'chrono-node';
import { getLocalDateString, getOffsetDateString } from './dateUtils';
import type { ParsedTaskInput, Priority } from '../types/task';

interface PriorityPattern {
  regex: RegExp;
  extract: (match: RegExpMatchArray) => string;
}

const PRIORITY_PATTERNS: PriorityPattern[] = [
  {
    regex: /\b(?:priority\s*:\s*|p:)(urgent|p1|high|important|medium|normal|p2|low|p3)\b/i,
    extract: (m) => m[1],
  },
  {
    regex: /(?:^|\s)!(urgent|high|medium|low|p1|p2|p3)\b/i,
    extract: (m) => m[1],
  },
  {
    regex: /,\s*(urgent|high|medium|low|p1|p2|p3|important)\b/i,
    extract: (m) => m[1],
  },
  {
    regex: /\b(urgent|asap|critical|high priority|important)\b/i,
    extract: () => 'high',
  },
  {
    regex: /\b(medium priority|moderate|normal priority)\b/i,
    extract: () => 'medium',
  },
  {
    regex: /\b(low priority|whenever|minor)\b/i,
    extract: () => 'low',
  },
  {
    regex: /\b(high|medium|low|p1|p2|p3)\b(?=$|\s)/i,
    extract: (m) => m[1],
  },
];

export function parseTaskInput(
  input: string,
  referenceDate: Date = new Date()
): ParsedTaskInput {
  const original = input ? input.trim() : '';
  if (!original) {
    return {
      title: '',
      rawInput: '',
      dueDate: null,
      dueTime: null,
      hasSpecificTime: false,
      dueDateTime: null,
      priority: 'medium',
      extractedDetails: { dateText: '', priorityText: '' },
    };
  }

  let text = original;
  let priority: Priority = 'medium';
  let priorityMatchedText = '';

  for (const { regex, extract } of PRIORITY_PATTERNS) {
    const match = text.match(regex);
    if (match) {
      const rawP = extract(match).toLowerCase();
      if (['urgent', 'p1', 'high', 'asap', 'critical', 'important'].includes(rawP)) {
        priority = 'high';
      } else if (['medium', 'normal', 'p2', 'moderate'].includes(rawP)) {
        priority = 'medium';
      } else if (['low', 'p3', 'minor', 'whenever'].includes(rawP)) {
        priority = 'low';
      }
      priorityMatchedText = match[0].trim();
      text = text.replace(regex, ' ').replace(/\s+/g, ' ').trim();
      break;
    }
  }

  let dueDate: string | null = null;
  let dueTime: string | null = null;
  let hasSpecificTime = false;
  let dueDateTime: string | null = null;
  let dateMatchedText = '';

  try {
    const parsedDates = chrono.parse(text, referenceDate, { forwardDate: true });
    if (parsedDates.length > 0) {
      const result = parsedDates[0];
      dateMatchedText = result.text;
      const start = result.start;

      hasSpecificTime = start.isCertain('hour');
      const dateObj = start.date();
      dueDate = getLocalDateString(dateObj);

      if (hasSpecificTime) {
        const hours = String(dateObj.getHours()).padStart(2, '0');
        const mins = String(dateObj.getMinutes()).padStart(2, '0');
        dueTime = `${hours}:${mins}`;
        dueDateTime = `${dueDate}T${dueTime}:00`;
      } else {
        dueDateTime = `${dueDate}T23:59:59`;
      }

      text = (
        text.substring(0, result.index) +
        text.substring(result.index + result.text.length)
      )
        .replace(/\s+/g, ' ')
        .trim();
    }
  } catch (err) {
    console.warn('Chrono parse warning:', err);
  }

  if (!dueDate) {
    const lower = text.toLowerCase();
    const today = new Date();
    if (/\b(today|tonight|this evening)\b/.test(lower)) {
      dueDate = getLocalDateString(today);
      dateMatchedText = 'today';
      text = text.replace(/\b(today|tonight|this evening)\b/i, '').trim();
    } else if (/\btomorrow\b/.test(lower)) {
      dueDate = getOffsetDateString(1);
      dateMatchedText = 'tomorrow';
      text = text.replace(/\btomorrow\b/i, '').trim();
    }

    const timeMatch = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
    if (timeMatch) {
      let h = parseInt(timeMatch[1], 10);
      const m = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
      const ampm = timeMatch[3].toLowerCase();
      if (ampm === 'pm' && h < 12) h += 12;
      if (ampm === 'am' && h === 12) h = 0;
      dueTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      hasSpecificTime = true;
      if (dueDate) {
        dueDateTime = `${dueDate}T${dueTime}:00`;
      }
      text = text.replace(timeMatch[0], '').trim();
    }
  }

  text = text
    .replace(/^(by|on|at|due|for|to)\s+/i, '')
    .replace(/\s+(by|on|at|due|for|to)$/i, '')
    .replace(/[,\-;!]+$/, '')
    .replace(/^[,\-;!]+/, '')
    .trim();

  if (!text) text = original;

  return {
    title: text,
    rawInput: original,
    dueDate,
    dueTime,
    hasSpecificTime,
    dueDateTime,
    priority,
    extractedDetails: {
      dateText: dateMatchedText,
      priorityText: priorityMatchedText,
    },
  };
}
