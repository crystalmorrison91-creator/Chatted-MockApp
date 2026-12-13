import { DeliveryStatus } from '../types';

export type DetectedMediaKind = 'text' | 'photo' | 'video' | 'document' | 'voice';

export interface ParsedParticipant {
  id: 'p1' | 'p2';
  name: string;
  role: string;
  messageCount: number;
}

export interface SmartParsedMessage {
  id: string;
  dateDivider?: string;
  dateLabel: string;
  participantIndex: 0 | 1;
  senderName: string;
  time: string;
  text: string;
  mediaKind: DetectedMediaKind;
  isPhotoPlaceholder: boolean;
  photoSlotIndex?: number;
  assignedPhotoId?: string;
  reaction?: string;
  status: DeliveryStatus;
  emojiCount: number;
}

export interface SmartConversationParseResult {
  participants: ParsedParticipant[];
  messages: SmartParsedMessage[];
  dateDividers: string[];
  meta: {
    startDate: string;
    endDate: string;
    daysCount: number;
    totalMessages: number;
    photoPlaceholderCount: number;
    videoPlaceholderCount: number;
    documentPlaceholderCount: number;
    voicePlaceholderCount: number;
    emojiCount: number;
    hasGeneratedTimestamps: boolean;
  };
}

export const EXAMPLE_SMART_CONVERSATION = `━━━━━━━━━━━━━━━━━━━━
MONDAY, NOVEMBER 16, 2026
━━━━━━━━━━━━━━━━━━━━

8:32 AM — John: Good morning Gideon, how are you doing?

8:35 AM — Gideon: Morning John! I'm doing great. How's everything with you?

8:37 AM — John: Everything is good. I've been thinking about the investment we discussed.

8:39 AM — Gideon: That's great. Have you decided what your investment goals are?

8:42 AM — John: I want to build another source of income, but I'm still new to trading.

8:45 AM — Gideon: That's fine. I'll guide you through the process and teach you how the market works.

9:02 AM — John: I was thinking about starting with $1,000.

9:05 AM — Gideon: We can discuss a strategy around that budget, focusing on risk management and gradual growth.

9:08 AM — John: How do you benefit from managing my trades?

9:12 AM — Gideon: We discussed a 20% performance fee on eligible net trading profits, while you retain 80%.

9:14 AM — John: So you don't earn a performance fee if we don't make a profit?

9:15 AM — Gideon: Correct. Everything should be agreed clearly upfront before getting started.

━━━━━━━━━━━━━━━━━━━━
TUESDAY, NOVEMBER 17, 2026
━━━━━━━━━━━━━━━━━━━━

10:15 AM — Gideon: Good morning John. Here's how we usually organize onboarding and account monitoring for clarity.

10:18 AM — John: Thanks! Please send over the steps when you can.

10:21 AM — Gideon: 📷 Sent a photo

10:24 AM — John: Got it 👍 Looks very clear. I'll deposit the $1,000 shortly.

10:46 AM — John: 📷 Sent a photo

10:47 AM — John: Deposit completed! Ready whenever you are.

10:50 AM — Gideon: Confirmed! I've updated your starting balance and set your risk parameters.

━━━━━━━━━━━━━━━━━━━━
WEDNESDAY, NOVEMBER 18, 2026
━━━━━━━━━━━━━━━━━━━━

11:05 AM — Gideon: Quick mid-week update — market momentum is steady and your active positions are currently +3.4% net.

11:09 AM — John: Nice! Looking forward to seeing how the week closes.

━━━━━━━━━━━━━━━━━━━━
FRIDAY, NOVEMBER 20, 2026
━━━━━━━━━━━━━━━━━━━━

4:15 PM — Gideon: Weekly Portfolio Summary is ready:
Initial investment: $1,000.00
Net profit: +$75.00
Performance fee (20%): -$15.00
Account balance after the fee: $1,060.00

4:18 PM — Gideon: 📷 Sent a photo

4:22 PM — John: Appreciate the transparent breakdown! Really happy with this first week.`;

const DECORATIVE_LINE_RE = /^[\s━─═\-_*~•·=]{4,}$/;

const MONTH_TYPOS: Array<[RegExp, string]> = [
  [/\bOctomber\b/gi, 'October'],
  [/\bOctobr\b/gi, 'October'],
  [/\bJanurary\b/gi, 'January'],
  [/\bFebuary\b/gi, 'February'],
  [/\bFeburary\b/gi, 'February'],
  [/\bSeptembr\b/gi, 'September'],
  [/\bNovembr\b/gi, 'November'],
  [/\bDecembr\b/gi, 'December'],
];

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const MONTH_MAP: Record<string, string> = {
  january: 'Jan', jan: 'Jan',
  february: 'Feb', feb: 'Feb',
  march: 'Mar', mar: 'Mar',
  april: 'Apr', apr: 'Apr',
  may: 'May',
  june: 'Jun', jun: 'Jun',
  july: 'Jul', jul: 'Jul',
  august: 'Aug', aug: 'Aug',
  september: 'Sep', sep: 'Sep', sept: 'Sep',
  october: 'Oct', oct: 'Oct', octomber: 'Oct', octobr: 'Oct',
  november: 'Nov', nov: 'Nov', novembr: 'Nov',
  december: 'Dec', dec: 'Dec', decembr: 'Dec'
};

export function formatAbbreviatedDate(date: Date = new Date()): string {
  return `${SHORT_MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function normalizeMonthTypos(text: string): string {
  let out = text;
  for (const [re, replacement] of MONTH_TYPOS) {
    out = out.replace(re, replacement);
  }
  return out;
}

export function cleanDividerLine(rawLine: string): string {
  let cleaned = rawLine.trim();
  // Strip leading/trailing markdown headings, asterisks, dashes, box-drawing, equals
  cleaned = cleaned
    .replace(/^(?:[#*━─═\-_=~•·]+\s*)+/, '')
    .replace(/(?:\s*[#*━─═\-_=~•·]+)+$/, '')
    .trim();
  // Normalize month typos like OCTOMBER -> October
  cleaned = normalizeMonthTypos(cleaned);
  return cleaned;
}

export function abbreviateDateDividerText(rawOrDate: string | Date, convertRelativeToday = false): string {
  if (rawOrDate instanceof Date) {
    return formatAbbreviatedDate(rawOrDate);
  }
  const cleaned = cleanDividerLine(rawOrDate);
  if (!cleaned) return formatAbbreviatedDate(new Date());

  if (/^today$/i.test(cleaned)) {
    return convertRelativeToday ? formatAbbreviatedDate(new Date()) : 'Today';
  }
  if (/^yesterday$/i.test(cleaned)) {
    if (!convertRelativeToday) return 'Yesterday';
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return formatAbbreviatedDate(d);
  }

  // Match Month Day(, Year) anywhere inside stripped string (e.g. "DAY 7- TUESDAY, OCTOBER 27, 2026" -> "Oct 27, 2026")
  const monthDayYear = cleaned.match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/i
  );
  if (monthDayYear) {
    const mon = MONTH_MAP[monthDayYear[1].toLowerCase()] || monthDayYear[1].slice(0, 3);
    const day = parseInt(monthDayYear[2], 10);
    const year = monthDayYear[3] || String(new Date().getFullYear());
    return `${mon} ${day}, ${year}`;
  }

  // Match Day Month Year e.g. "27 October 2026"
  const dayMonthYear = cleaned.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?(?:,?\s+(\d{4}))?\b/i
  );
  if (dayMonthYear) {
    const day = parseInt(dayMonthYear[1], 10);
    const mon = MONTH_MAP[dayMonthYear[2].toLowerCase()] || dayMonthYear[2].slice(0, 3);
    const year = dayMonthYear[3] || String(new Date().getFullYear());
    return `${mon} ${day}, ${year}`;
  }

  // Match numeric dates MM/DD/YYYY or YYYY-MM-DD
  const iso = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) {
    const mIdx = Math.max(0, Math.min(11, parseInt(iso[2], 10) - 1));
    return `${SHORT_MONTHS[mIdx]} ${parseInt(iso[3], 10)}, ${iso[1]}`;
  }
  const us = cleaned.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (us) {
    const mIdx = Math.max(0, Math.min(11, parseInt(us[1], 10) - 1));
    const yr = us[3].length === 2 ? `20${us[3]}` : us[3];
    return `${SHORT_MONTHS[mIdx]} ${parseInt(us[2], 10)}, ${yr}`;
  }

  return cleaned;
}

export function getStarterDateDivider(
  appType?: string,
  whatsappAutoAbbreviate = true
): string {
  if (appType === 'whatsapp' && whatsappAutoAbbreviate) {
    return formatAbbreviatedDate(new Date());
  }
  return 'Today';
}

const MONTH_NAMES =
  '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\\.?';
const WEEKDAY_NAMES =
  '(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Tues|Wed|Thu|Thur|Fri|Sat|Sun)';
const DAY_NUM_PREFIX = '(?:(?:DAY\\s+)?\\d+\\s*[-–—:|.]\\s*)?';

const STANDALONE_DATE_RES = [
  // e.g. "DAY 7- TUESDAY, OCTOBER 27, 2026", "7- TUESDAY, OCT 27, 2026", "TUESDAY OCTOBER 27, 2026"
  new RegExp(`^${DAY_NUM_PREFIX}(?:${WEEKDAY_NAMES},?\\s+)?${MONTH_NAMES}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?$`, 'i'),
  new RegExp(`^${DAY_NUM_PREFIX}(?:${WEEKDAY_NAMES},?\\s+)?\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH_NAMES}(?:,?\\s+\\d{4})?$`, 'i'),
  /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/,
  /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/,
  /^(Today|Yesterday|Tomorrow)$/i,
  /^(Day\s+\d+|Week\s+\d+|Month\s+\d+)(?:\s*[-–—:]\s*.+)?$/i
];

// Pattern A: "8:32 AM — John: Hello" | "14:05 - Gideon: Hi"
const TIME_DASH_NAME_RE =
  /^\[?(\d{1,2}:\d{2}(?:\s*[APap][Mm])?)\]?\s*(?:[—–\-|•]|at)?\s+([^:\n]{1,42}?):\s*(.*)$/;

// Pattern B: "[11/16/26, 8:32 AM] John: Hello" or "11/16/2026, 8:32 AM - John: Hello"
const DATETIME_NAME_RE =
  /^\[?(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s+(\d{1,2}:\d{2}(?:\s*[APap][Mm])?)\]?\s*(?:[-—–]|)\s*([^:\n]{1,42}?):\s*(.*)$/;

// Pattern C: "John (8:32 AM): Hello" or "John [8:32 AM]: Hello"
const NAME_PAREN_TIME_RE =
  /^([^:\n()[\]]{1,40}?)\s*[([](?:.*?)(\d{1,2}:\d{2}(?:\s*[APap][Mm])?)[)\]]\s*:\s*(.*)$/;

// Pattern D: "John: Hello" (no timestamp, avoid matching summary keys like "Initial investment: $1,000")
const SIMPLE_NAME_RE = /^([A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ0-9_'.-]{0,24}(?:\s+[A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ0-9_'.-]{0,20})?):\s+(.+)$/;

const SUMMARY_LINE_PREFIXES = [
  'initial investment',
  'net profit',
  'gross profit',
  'performance fee',
  'account balance',
  'total balance',
  'balance',
  'profit',
  'fee',
  'deposit',
  'withdrawal',
  'note',
  'status',
  'date',
  'amount',
  'total',
  'roi',
  'summary'
];

function extractDateDivider(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 110) return null;
  // Never confuse a timestamped speaker line ("8:32 AM — John: ...") for a divider
  if (/\d{1,2}:\d{2}/.test(trimmed)) return null;
  const cleaned = cleanDividerLine(trimmed);
  if (!cleaned) return null;
  if (STANDALONE_DATE_RES.some((re) => re.test(cleaned))) {
    return cleaned;
  }
  return null;
}

function isDateDividerLine(line: string): boolean {
  return extractDateDivider(line) !== null;
}

function normalizeTimeDisplay(rawTime: string): string {
  const clean = rawTime.trim().replace(/\s+/g, ' ').toUpperCase();
  const m24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h = parseInt(m24[1], 10);
    const min = m24[2];
    if (h >= 0 && h <= 23) {
      const period = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${h12}:${min} ${period}`;
    }
  }
  return rawTime.trim().replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
}

function formatMinutesAsTime(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

function countEmojis(text: string): number {
  const matches = text.match(/[\p{Extended_Pictographic}]/gu);
  return matches ? matches.length : 0;
}

function extractInlineReaction(text: string): { cleanText: string; reaction?: string } {
  const reactMatch = text.match(/\s*(?:\(|\[)?reacted(?:\s+with)?\s*([\p{Extended_Pictographic}]+)(?:\)|\])?\s*$/iu);
  if (reactMatch) {
    return {
      cleanText: text.slice(0, reactMatch.index).trim(),
      reaction: reactMatch[1]
    };
  }
  return { cleanText: text };
}

function detectMediaKind(text: string): DetectedMediaKind {
  const lower = text.trim().toLowerCase();
  if (
    lower === '📷' ||
    lower === '📸' ||
    lower === '[photo]' ||
    lower === '[image]' ||
    lower === '(photo)' ||
    lower === 'sent a photo' ||
    lower === '📷 sent a photo' ||
    lower === '📸 sent a photo' ||
    lower === '📷 photo' ||
    /^📷\s*(sent a )?photo$/i.test(lower) ||
    /^\[(photo|image|picture)\b[^\]]*\]$/i.test(lower)
  ) {
    return 'photo';
  }
  if (
    lower === '🎥' ||
    lower === '🎬' ||
    lower === '[video]' ||
    lower === 'sent a video' ||
    lower === '🎥 sent a video' ||
    /^\[(video|clip)\b[^\]]*\]$/i.test(lower)
  ) {
    return 'video';
  }
  if (
    lower === '📄' ||
    lower === '📎' ||
    lower === '[document]' ||
    lower === '[doc]' ||
    lower === '[pdf]' ||
    lower === '[file]' ||
    lower === 'sent a document' ||
    lower === '📄 sent a document' ||
    /^\[(document|doc|pdf|file)\b[^\]]*\]$/i.test(lower)
  ) {
    return 'document';
  }
  if (
    lower === '🎤' ||
    lower === '🎙️' ||
    lower === '[voice note]' ||
    lower === '[voice]' ||
    lower === '[audio]' ||
    lower === 'sent a voice note' ||
    lower === '🎤 sent a voice note' ||
    /^🎤\s*\[(voice\s*note|voice|audio)\b[^\]]*\]$/i.test(lower) ||
    /^\[(voice\s*note|voice|audio)\b[^\]]*\]$/i.test(lower)
  ) {
    return 'voice';
  }
  return 'text';
}

function inferParticipantRole(name: string, allText: string, index: number): string {
  const lower = allText.toLowerCase();
  const cleanName = name.trim();
  // Check explicit role in parentheses in name e.g. "John (Investor)"
  const parenRole = cleanName.match(/\(([^)]+)\)$/);
  if (parenRole) return parenRole[1].trim();

  if (
    lower.includes('performance fee') ||
    lower.includes('managing my trades') ||
    lower.includes('manage your') ||
    lower.includes("i'll guide you") ||
    lower.includes('updated your starting balance') ||
    lower.includes('weekly portfolio summary') ||
    lower.includes('account balance')
  ) {
    return 'Account Manager';
  }
  if (
    lower.includes('starting with $') ||
    lower.includes('new to trading') ||
    lower.includes('investment we discussed') ||
    lower.includes('deposit completed') ||
    lower.includes('how do you benefit')
  ) {
    return 'Investor';
  }
  if (lower.includes('order') && lower.includes('shipping')) {
    return 'Customer';
  }
  if (lower.includes('tracking number') || lower.includes('refund') || lower.includes('assist you')) {
    return 'Support Specialist';
  }
  if (lower.includes('appointment') || lower.includes('consultation')) {
    return index === 0 ? 'Client' : 'Advisor';
  }
  return index === 0 ? 'Contact' : 'Representative';
}

function cleanSpeakerName(raw: string): string {
  return raw
    .replace(/\s*\([^)]+\)\s*$/, '')
    .replace(/^[-—•\s]+/, '')
    .trim();
}

export function parseSmartConversationText(rawInput: string): SmartConversationParseResult {
  const lines = rawInput.replace(/\r\n/g, '\n').split('\n');
  let currentDateDivider: string | undefined = undefined;
  let pendingDividerForNextMessage: string | undefined = undefined;
  const dateDividers: string[] = [];

  interface DraftMsg {
    id: string;
    dateDivider?: string;
    dateLabel: string;
    senderRaw: string;
    timeRaw?: string;
    text: string;
  }

  const drafts: DraftMsg[] = [];
  let msgCounter = 0;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();
    if (!line) continue;
    if (DECORATIVE_LINE_RE.test(line)) continue;

    // 1. Check standalone date divider
    const detectedDivider = extractDateDivider(line);
    if (detectedDivider) {
      currentDateDivider = detectedDivider;
      pendingDividerForNextMessage = detectedDivider;
      if (!dateDividers.includes(detectedDivider)) {
        dateDividers.push(detectedDivider);
      }
      continue;
    }

    // Strip common markdown bold wrappers (**time**, **Name:**) if an external AI adds them
    const normalizedLine = line.replace(/\*\*/g, '');

    // 2. Check message start patterns
    let timeRaw: string | undefined;
    let senderRaw: string | undefined;
    let body: string | undefined;

    const mDateTime = normalizedLine.match(DATETIME_NAME_RE);
    if (mDateTime) {
      const dateStr = mDateTime[1].trim();
      if (dateStr !== currentDateDivider) {
        currentDateDivider = dateStr;
        pendingDividerForNextMessage = dateStr;
        if (!dateDividers.includes(dateStr)) dateDividers.push(dateStr);
      }
      timeRaw = mDateTime[2];
      senderRaw = mDateTime[3];
      body = mDateTime[4];
    } else {
      const mTimeDash = normalizedLine.match(TIME_DASH_NAME_RE);
      if (mTimeDash) {
        timeRaw = mTimeDash[1];
        senderRaw = mTimeDash[2];
        body = mTimeDash[3];
      } else {
        const mNameParen = normalizedLine.match(NAME_PAREN_TIME_RE);
        if (mNameParen) {
          senderRaw = mNameParen[1];
          timeRaw = mNameParen[2];
          body = mNameParen[3];
        } else {
          const mSimple = normalizedLine.match(SIMPLE_NAME_RE);
          if (mSimple) {
            const candidateSpeaker = mSimple[1].trim().toLowerCase();
            const isSummaryKey = SUMMARY_LINE_PREFIXES.some(
              (prefix) => candidateSpeaker === prefix || candidateSpeaker.startsWith(prefix + ' ')
            );
            // Treat as continuation line if inside an active message AND looks like breakdown/list item
            if (!isSummaryKey) {
              senderRaw = mSimple[1];
              body = mSimple[2];
            }
          }
        }
      }
    }

    if (senderRaw !== undefined && body !== undefined) {
      msgCounter += 1;
      drafts.push({
        id: `smart-msg-${msgCounter}-${Date.now()}`,
        dateDivider: pendingDividerForNextMessage,
        dateLabel: currentDateDivider || 'Today',
        senderRaw: senderRaw.trim(),
        timeRaw,
        text: body.trim()
      });
      pendingDividerForNextMessage = undefined;
    } else if (drafts.length > 0) {
      // Multi-line continuation of the active message
      const prev = drafts[drafts.length - 1];
      prev.text = prev.text ? `${prev.text}\n${line}` : line;
    }
  }

  // Group speakers into 2 primary participants
  const speakerTextMap = new Map<string, string[]>();
  const speakerOrder: string[] = [];

  for (const d of drafts) {
    const cleanName = cleanSpeakerName(d.senderRaw);
    if (!cleanName) continue;
    if (!speakerTextMap.has(cleanName)) {
      speakerTextMap.set(cleanName, []);
      speakerOrder.push(cleanName);
    }
    speakerTextMap.get(cleanName)!.push(d.text);
  }

  const p1Name = speakerOrder[0] || 'Participant 1';
  const p2Name = speakerOrder[1] || (speakerOrder[0] ? 'Participant 2' : 'Participant 2');

  const p1Texts = (speakerTextMap.get(p1Name) || []).join('\n');
  const p2Texts = (speakerTextMap.get(p2Name) || []).join('\n');

  const p1Role = inferParticipantRole(
    drafts.find((d) => cleanSpeakerName(d.senderRaw) === p1Name)?.senderRaw || p1Name,
    p1Texts,
    0
  );
  const p2Role = inferParticipantRole(
    drafts.find((d) => cleanSpeakerName(d.senderRaw) === p2Name)?.senderRaw || p2Name,
    p2Texts,
    1
  );

  let photoCounter = 0;
  let videoCounter = 0;
  let docCounter = 0;
  let voiceCounter = 0;
  let totalEmojis = 0;
  let hasGeneratedTimestamps = false;
  let syntheticClockMinutes = 9 * 60; // 9:00 AM start if missing timestamps
  let lastSyntheticDateLabel = '';

  const messages: SmartParsedMessage[] = drafts.map((d, idx) => {
    const cleanName = cleanSpeakerName(d.senderRaw);
    const participantIndex: 0 | 1 = cleanName === p2Name ? 1 : 0;

    if (d.dateLabel !== lastSyntheticDateLabel) {
      lastSyntheticDateLabel = d.dateLabel;
      syntheticClockMinutes = 9 * 60 + ((idx % 3) * 7);
    }

    let finalTime: string;
    if (d.timeRaw) {
      finalTime = normalizeTimeDisplay(d.timeRaw);
    } else {
      hasGeneratedTimestamps = true;
      finalTime = formatMinutesAsTime(syntheticClockMinutes);
      syntheticClockMinutes += 3 + (idx % 4);
    }

    const { cleanText, reaction } = extractInlineReaction(d.text);
    const mediaKind = detectMediaKind(cleanText);
    const isPhotoPlaceholder = mediaKind === 'photo';
    let photoSlotIndex: number | undefined;

    if (isPhotoPlaceholder) {
      photoSlotIndex = photoCounter;
      photoCounter += 1;
    } else if (mediaKind === 'video') {
      videoCounter += 1;
    } else if (mediaKind === 'document') {
      docCounter += 1;
    } else if (mediaKind === 'voice') {
      voiceCounter += 1;
    }

    const emojiCount = countEmojis(cleanText) + (reaction ? 1 : 0);
    totalEmojis += emojiCount;

    return {
      id: d.id,
      dateDivider: d.dateDivider,
      dateLabel: d.dateLabel,
      participantIndex,
      senderName: participantIndex === 0 ? p1Name : p2Name,
      time: finalTime,
      text: cleanText,
      mediaKind,
      isPhotoPlaceholder,
      photoSlotIndex,
      reaction,
      status: 'read',
      emojiCount
    };
  });

  const p1Count = messages.filter((m) => m.participantIndex === 0).length;
  const p2Count = messages.filter((m) => m.participantIndex === 1).length;

  const uniqueDates = Array.from(new Set(messages.map((m) => m.dateLabel).filter(Boolean)));
  const startDate = uniqueDates[0] || 'Today';
  const endDate = uniqueDates[uniqueDates.length - 1] || startDate;

  return {
    participants: [
      { id: 'p1', name: p1Name, role: p1Role, messageCount: p1Count },
      { id: 'p2', name: p2Name, role: p2Role, messageCount: p2Count }
    ],
    messages,
    dateDividers: uniqueDates,
    meta: {
      startDate,
      endDate,
      daysCount: Math.max(uniqueDates.length, messages.length > 0 ? 1 : 0),
      totalMessages: messages.length,
      photoPlaceholderCount: photoCounter,
      videoPlaceholderCount: videoCounter,
      documentPlaceholderCount: docCounter,
      voicePlaceholderCount: voiceCounter,
      emojiCount: totalEmojis,
      hasGeneratedTimestamps
    }
  };
}
