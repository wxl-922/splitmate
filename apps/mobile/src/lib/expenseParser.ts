import { formatDateParts } from './date';
import { centsToInput, parseAmountInput, sanitizeAmountInput } from './money';
import { rebalanceAllocations } from './split';
import type { BillDraft, EditableAllocation, Member } from '../types';

export type ParsedExpenseParticipant = {
  name: string;
  amountText?: string;
};

export type ParsedExpenseDraft = {
  title?: string;
  totalAmountText?: string;
  dateText?: string;
  billDate?: number;
  paidBy: ParsedExpenseParticipant[];
  sharedBy: ParsedExpenseParticipant[];
};

// Splitmate bill-creation draft shape for natural-language expense input.
// This stays frontend-friendly for now, but the response shape is modular so it can
// move behind a backend later without forcing broad UI refactors.
export type ParsedBillCreationDraft = ParsedExpenseDraft;

type ResolvedParticipant = {
  memberId: string;
  memberName: string;
  amountText?: string;
};

type ParticipantAmountResolution =
  | { type: 'auto' }
  | { type: 'manual'; amountCents: number; amountInput: string }
  | { type: 'remainder' };

type AllocationApplicationResult = {
  entries: EditableAllocation[];
  preferredMemberId?: string;
};

const GENERIC_COLLECTIVE_PARTICIPANT_NAMES = new Set([
  'all',
  'all of us',
  'all members',
  'everyone',
  'everybody',
  'us',
  'we',
  '全部',
  '全员',
  '大家',
  '所有人',
  '我们',
]);

const COLLECTIVE_SHARE_PATTERN =
  /(?:我们|大家|全员|全部|所有人|一起|all of us|everyone|everybody|we\b|together)/iu;

const GENERIC_PERSON_REFERENCES = new Set([
  'he',
  'her',
  'him',
  'i',
  'me',
  'she',
  'someone',
  'somebody',
  'they',
  'we',
  'you',
  '他',
  '她',
  '他们',
  '她们',
  '大家',
  '我',
  '我们',
  '有人',
  '某人',
]);

const SHARE_EXCLUSION_PATTERNS = [
  /(?:除了|除去|除开|不含|不包括|不算|不让|不带)\s*([^，。,.!?！？\n]+)/gu,
  /([^，。,.!?！？\n]+?)\s*(?:不参加|不分摊|不用分|不用出|不出钱|除外|以外|没坐|没吃|没喝|没去|没用|没参与)/gu,
  /except\s+([^,.;!?，。！？\n]+)/giu,
];

const PAYER_MENTION_PATTERNS = [
  /([A-Za-z\u4E00-\u9FFF]{1,20})\s*(?:付的钱|付了|付|出了|出|垫了|垫|买单|付款|支付|结账|结的账)/gu,
  /(?:由|让)\s*([A-Za-z\u4E00-\u9FFF]{1,20})\s*(?:付|出|垫|买单|付款|支付|结账)/gu,
  /(?:payer|paid by)\s*(?:is|:|：)?\s*([A-Za-z\u4E00-\u9FFF]{1,20})/giu,
  /([A-Za-z\u4E00-\u9FFF]{1,20})\s*(?:paid|pays|paying)/giu,
];

const CHINESE_DIGIT_VALUES: Record<string, number> = {
  '零': 0,
  '〇': 0,
  '一': 1,
  '二': 2,
  '两': 2,
  '三': 3,
  '四': 4,
  '五': 5,
  '六': 6,
  '七': 7,
  '八': 8,
  '九': 9,
};

const CHINESE_SMALL_UNIT_VALUES: Record<string, number> = {
  '十': 10,
  '百': 100,
  '千': 1000,
};

const CHINESE_LARGE_UNIT_VALUES: Record<string, number> = {
  '万': 10000,
  '亿': 100000000,
};

function trimParticipantName(value: string) {
  return value.trim().replace(/^[,，:：\s]+|[,，:：\s]+$/g, '');
}

function normalizeLooseText(value: string) {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[\s,，。.!?！？:：'"`~\-_/\\()（）[\]【】{}]+/g, '');
}

function stripTrailingZeros(value: number) {
  if (!Number.isFinite(value)) {
    return '';
  }

  return value.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}

function parseChineseIntegerPart(value: string) {
  let total = 0;
  let section = 0;
  let number = 0;

  for (const char of value) {
    if (char in CHINESE_DIGIT_VALUES) {
      number = CHINESE_DIGIT_VALUES[char];
      continue;
    }

    if (char in CHINESE_SMALL_UNIT_VALUES) {
      section += (number || 1) * CHINESE_SMALL_UNIT_VALUES[char];
      number = 0;
      continue;
    }

    if (char in CHINESE_LARGE_UNIT_VALUES) {
      section += number;
      total += section * CHINESE_LARGE_UNIT_VALUES[char];
      section = 0;
      number = 0;
      continue;
    }

    return null;
  }

  return total + section + number;
}

function parseChineseColloquialNumber(value: string) {
  const colloquialPatterns = [
    { unit: '万', lowerUnitPattern: /千|百|十/u, baseMultiplier: 10000, trailingMultiplier: 1000 },
    { unit: '千', lowerUnitPattern: /百|十/u, baseMultiplier: 1000, trailingMultiplier: 100 },
    { unit: '百', lowerUnitPattern: /十/u, baseMultiplier: 100, trailingMultiplier: 10 },
  ];

  for (const pattern of colloquialPatterns) {
    if (pattern.lowerUnitPattern.test(value)) {
      continue;
    }

    const match = value.match(
      new RegExp(`^([零〇一二两三四五六七八九十百千万亿]+)${pattern.unit}([一二两三四五六七八九])$`, 'u')
    );

    if (!match) {
      continue;
    }

    const baseValue = parseChineseIntegerPart(match[1]);
    const trailingDigit = CHINESE_DIGIT_VALUES[match[2]];

    if (baseValue === null || trailingDigit === undefined) {
      continue;
    }

    return baseValue * pattern.baseMultiplier + trailingDigit * pattern.trailingMultiplier;
  }

  return null;
}

function parseLooseNumber(value: string) {
  const normalizedValue = value
    .trim()
    .replace(/\s+/g, '')
    .replace(/[$¥￥,%]/g, '')
    .replace(/(?:人民币|块钱|块|元|rmb|usd|dollars?|percent|percentage)/giu, '');

  if (!normalizedValue) {
    return null;
  }

  if (/^\d+(?:\.\d+)?$/.test(normalizedValue)) {
    return Number.parseFloat(normalizedValue);
  }

  const colloquialValue = parseChineseColloquialNumber(normalizedValue);

  if (colloquialValue !== null) {
    return colloquialValue;
  }

  const [integerPart, decimalPart] = normalizedValue.split('点');
  const integerValue = parseChineseIntegerPart(integerPart);

  if (integerValue === null) {
    return null;
  }

  if (!decimalPart) {
    return integerValue;
  }

  let decimalValue = 0;
  let placeValue = 0.1;

  for (const char of decimalPart.slice(0, 2)) {
    let digit: number | undefined;

    if (/^\d$/.test(char)) {
      digit = Number.parseInt(char, 10);
    } else {
      digit = CHINESE_DIGIT_VALUES[char];
    }

    if (digit === undefined) {
      return null;
    }

    decimalValue += digit * placeValue;
    placeValue /= 10;
  }

  return integerValue + decimalValue;
}

function normalizeAmountTextCandidate(value: string) {
  const normalizedValue = value
    .trim()
    .replace(/[$¥￥,\s]/g, '')
    .replace(/(?:人民币|块钱|块|元|rmb|usd|dollars?)/giu, '');

  if (!normalizedValue || normalizedValue.includes('%')) {
    return null;
  }

  const parsedValue = parseLooseNumber(normalizedValue);

  if (parsedValue === null) {
    return null;
  }

  return stripTrailingZeros(parsedValue);
}

function canonicalizeSemanticAmountText(value: string) {
  const normalizedValue = value.trim().toLocaleLowerCase();

  if (!normalizedValue) {
    return undefined;
  }

  if (
    normalizedValue.includes('rest') ||
    normalizedValue.includes('remaining') ||
    normalizedValue.includes('remainder') ||
    normalizedValue.includes('剩下') ||
    normalizedValue.includes('其余') ||
    normalizedValue.includes('剩余')
  ) {
    return 'remainder';
  }

  if (
    normalizedValue.includes('half') ||
    normalizedValue === '半' ||
    normalizedValue.includes('一半')
  ) {
    return '50%';
  }

  if (normalizedValue.includes('quarter') || normalizedValue.includes('四分之一')) {
    return '25%';
  }

  if (normalizedValue.includes('third') || normalizedValue.includes('三分之一')) {
    return '1/3';
  }

  if (
    normalizedValue.includes('all') ||
    normalizedValue.includes('full') ||
    normalizedValue.includes('全部') ||
    normalizedValue.includes('全额')
  ) {
    return '100%';
  }

  const chinesePercentMatch = normalizedValue.match(/百分之([零〇一二两三四五六七八九十百千万\d点]+)/u);

  if (chinesePercentMatch) {
    const percentValue = parseLooseNumber(chinesePercentMatch[1]);

    if (percentValue !== null) {
      return `${stripTrailingZeros(percentValue)}%`;
    }
  }

  return undefined;
}

function getNameMatchScore(candidateName: string, rawName: string) {
  const normalizedCandidateName = normalizeLooseText(candidateName);
  const normalizedRawName = normalizeLooseText(rawName);

  if (!normalizedCandidateName || !normalizedRawName) {
    return -1;
  }

  if (normalizedCandidateName === normalizedRawName) {
    return 1000;
  }

  if (normalizedCandidateName.includes(normalizedRawName)) {
    return 850 + normalizedRawName.length;
  }

  if (normalizedRawName.includes(normalizedCandidateName)) {
    return 800 + normalizedCandidateName.length;
  }

  if (
    normalizedCandidateName.startsWith(normalizedRawName) ||
    normalizedCandidateName.endsWith(normalizedRawName)
  ) {
    return 700 + normalizedRawName.length;
  }

  let overlapCount = 0;

  for (const char of new Set(normalizedRawName.split(''))) {
    if (normalizedCandidateName.includes(char)) {
      overlapCount += 1;
    }
  }

  if (overlapCount > 0) {
    return 500 + overlapCount * 10;
  }

  return -1;
}

function mapParticipantsToMemberNames(
  participants: ParsedExpenseParticipant[],
  memberNames: string[]
) {
  if (memberNames.length === 0) {
    return participants;
  }

  const availableMemberNames = [...memberNames];

  return participants
    .map((participant) => {
      let bestMatchIndex = -1;
      let bestScore = -1;

      availableMemberNames.forEach((memberName, index) => {
        const score = getNameMatchScore(memberName, participant.name);

        if (score > bestScore) {
          bestScore = score;
          bestMatchIndex = index;
        }
      });

      if (bestMatchIndex < 0) {
        return participant;
      }

      const [matchedMemberName] = availableMemberNames.splice(bestMatchIndex, 1);

      return {
        ...participant,
        name: matchedMemberName,
      };
    })
    .filter(
      (participant, index, entries) =>
        entries.findIndex((entry) => entry.name === participant.name) === index
    );
}

function resolveMemberName(memberNames: string[], rawName: string) {
  let bestMatch = '';
  let bestScore = -1;

  for (const memberName of memberNames) {
    const score = getNameMatchScore(memberName, rawName);

    if (score > bestScore) {
      bestScore = score;
      bestMatch = memberName;
    }
  }

  return bestScore >= 0 ? bestMatch : '';
}

function extractExcludedMemberNames(message: string, memberNames: string[]) {
  const excludedMemberNames = new Set<string>();

  for (const pattern of SHARE_EXCLUSION_PATTERNS) {
    for (const match of message.matchAll(pattern)) {
      const segment = match[1] || '';

      for (const token of segment.split(/[、,，和与及跟/ ]+/u)) {
        const resolvedMemberName = resolveMemberName(memberNames, token);

        if (resolvedMemberName) {
          excludedMemberNames.add(resolvedMemberName);
        }
      }
    }
  }

  return excludedMemberNames;
}

function extractPayerMentionNames(message: string, memberNames: string[]) {
  const payerMentionNames = new Set<string>();

  for (const pattern of PAYER_MENTION_PATTERNS) {
    for (const match of message.matchAll(pattern)) {
      const resolvedMemberName = resolveMemberName(memberNames, match[1] || '');

      if (resolvedMemberName) {
        payerMentionNames.add(resolvedMemberName);
      }
    }
  }

  return payerMentionNames;
}

function hasCollectiveShareReference(message: string) {
  return COLLECTIVE_SHARE_PATTERN.test(message);
}

function hasOnlyPayersAsSharedBy(
  sharedBy: ParsedExpenseParticipant[],
  paidBy: ParsedExpenseParticipant[],
  payerMentionNames: Set<string>
) {
  if (sharedBy.length === 0 || (paidBy.length === 0 && payerMentionNames.size === 0)) {
    return false;
  }

  const paidByNames = new Set(paidBy.map((participant) => participant.name));

  return sharedBy.every(
    (participant) => paidByNames.has(participant.name) || payerMentionNames.has(participant.name)
  );
}

function dateAtLocalNoon(date: Date) {
  const nextDate = new Date(date);
  nextDate.setHours(12, 0, 0, 0);

  return nextDate.getTime();
}

function addLocalDays(baseDate: Date, days: number) {
  const nextDate = new Date(baseDate);
  nextDate.setDate(nextDate.getDate() + days);

  return dateAtLocalNoon(nextDate);
}

function parseRelativeBillDate(message: string, now = new Date()) {
  const normalizedMessage = message.toLocaleLowerCase();

  if (
    normalizedMessage.includes('前天') ||
    normalizedMessage.includes('day before yesterday')
  ) {
    return addLocalDays(now, -2);
  }

  if (
    normalizedMessage.includes('昨天') ||
    normalizedMessage.includes('昨晚') ||
    normalizedMessage.includes('yesterday')
  ) {
    return addLocalDays(now, -1);
  }

  if (
    normalizedMessage.includes('明天') ||
    normalizedMessage.includes('tomorrow')
  ) {
    return addLocalDays(now, 1);
  }

  if (
    normalizedMessage.includes('今天') ||
    normalizedMessage.includes('今晚') ||
    normalizedMessage.includes('刚刚') ||
    normalizedMessage.includes('today') ||
    normalizedMessage.includes('tonight')
  ) {
    return dateAtLocalNoon(now);
  }

  return undefined;
}

function parseDateText(value: string | undefined) {
  const dateText = value?.trim();

  if (!dateText) {
    return undefined;
  }

  const match = dateText.match(/^(\d{4})-(\d{2})-(\d{2})$/u);

  if (!match) {
    return undefined;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }

  return date.getTime();
}

function sanitizeParticipants(
  participants: ParsedExpenseParticipant[] | undefined,
  options?: {
    allowCollectiveReference?: boolean;
  }
) {
  return (participants ?? [])
    .map((participant) => ({
      name: trimParticipantName(participant.name ?? ''),
      amountText: participant.amountText
        ? normalizeAmountTextCandidate(participant.amountText) ||
          canonicalizeSemanticAmountText(participant.amountText) ||
          participant.amountText.trim()
        : undefined,
    }))
    .filter((participant) => {
      if (!participant.name) {
        return false;
      }

      if (options?.allowCollectiveReference) {
        return true;
      }

      return !GENERIC_PERSON_REFERENCES.has(participant.name.toLocaleLowerCase());
    });
}

function deriveTotalAmountTextFromPayers(paidBy: ParsedExpenseParticipant[]) {
  if (paidBy.length === 0) {
    return undefined;
  }

  let totalCents = 0;

  for (const participant of paidBy) {
    if (!participant.amountText) {
      return undefined;
    }

    const normalizedAmount = normalizeAmountTextCandidate(participant.amountText);

    if (!normalizedAmount) {
      return undefined;
    }

    const amountCents = parseAmountInput(sanitizeAmountInput(normalizedAmount));

    if (amountCents <= 0) {
      return undefined;
    }

    totalCents += amountCents;
  }

  return totalCents > 0 ? centsToInput(totalCents) : undefined;
}

export function sanitizeParsedExpenseDraft(
  parsedDraft: ParsedExpenseDraft,
  userMessage: string,
  memberNames: string[]
) {
  const rawSharedBy = sanitizeParticipants(parsedDraft.sharedBy, {
    allowCollectiveReference: true,
  });
  const sanitizedPaidBy = mapParticipantsToMemberNames(
    sanitizeParticipants(parsedDraft.paidBy),
    memberNames
  );
  const sanitizedSharedBy = mapParticipantsToMemberNames(rawSharedBy, memberNames);
  const hasCollectiveSharedByReference = rawSharedBy.some((participant) =>
    GENERIC_COLLECTIVE_PARTICIPANT_NAMES.has(participant.name.toLocaleLowerCase())
  );
  const hasCollectiveReference = hasCollectiveShareReference(userMessage);
  const excludedMemberNames = extractExcludedMemberNames(userMessage, memberNames);
  const payerMentionNames = extractPayerMentionNames(userMessage, memberNames);
  const filteredSharedBy = sanitizedSharedBy.filter(
    (participant) => !excludedMemberNames.has(participant.name)
  );
  const shouldDefaultCollectiveShare =
    hasCollectiveReference &&
    hasOnlyPayersAsSharedBy(filteredSharedBy, sanitizedPaidBy, payerMentionNames);
  const sharedByFromExclusions =
    memberNames.length > 0 && excludedMemberNames.size > 0
      ? memberNames
          .filter((memberName) => !excludedMemberNames.has(memberName))
          .map((memberName) => ({ name: memberName }))
      : [];
  const totalAmountText =
    normalizeAmountTextCandidate(parsedDraft.totalAmountText || '') ||
    deriveTotalAmountTextFromPayers(sanitizedPaidBy);

  return {
    title: parsedDraft.title?.trim() || undefined,
    totalAmountText,
    dateText: parsedDraft.dateText?.trim() || undefined,
    billDate:
      parsedDraft.billDate ??
      parseDateText(parsedDraft.dateText) ??
      parseRelativeBillDate(userMessage),
    paidBy: sanitizedPaidBy,
    sharedBy:
      hasCollectiveSharedByReference || shouldDefaultCollectiveShare
        ? sharedByFromExclusions
        : hasCollectiveReference && filteredSharedBy.length === 0
          ? sharedByFromExclusions
        : filteredSharedBy.length > 0
          ? filteredSharedBy
          : sharedByFromExclusions,
  } satisfies ParsedExpenseDraft;
}

export function resolveParticipantsToMembers(
  members: Member[],
  participants: ParsedExpenseParticipant[]
) {
  const availableMembers = [...members];
  const resolvedParticipants: ResolvedParticipant[] = [];

  for (const participant of participants) {
    const normalizedName = participant.name.trim();

    if (!normalizedName) {
      continue;
    }

    let bestMatchIndex = -1;
    let bestScore = -1;

    availableMembers.forEach((member, index) => {
      const score = getNameMatchScore(member.name, normalizedName);

      if (score > bestScore) {
        bestScore = score;
        bestMatchIndex = index;
      }
    });

    if (bestMatchIndex >= 0) {
      const matchedMember = availableMembers.splice(bestMatchIndex, 1)[0];
      resolvedParticipants.push({
        memberId: matchedMember.id,
        memberName: matchedMember.name,
        amountText: participant.amountText,
      });
    }
  }

  return resolvedParticipants;
}

function parseFractionRatio(value: string) {
  const normalizedValue = value.trim().toLocaleLowerCase();

  if (
    normalizedValue.includes('half') ||
    normalizedValue === '半' ||
    normalizedValue.includes('一半')
  ) {
    return 0.5;
  }

  if (normalizedValue.includes('quarter') || normalizedValue.includes('四分之一')) {
    return 0.25;
  }

  if (normalizedValue.includes('third') || normalizedValue.includes('三分之一')) {
    return 1 / 3;
  }

  const percentMatch =
    normalizedValue.match(/([0-9]+(?:\.[0-9]+)?)\s*%/u) ||
    normalizedValue.match(/([0-9]+(?:\.[0-9]+)?)\s*percent/u);

  if (percentMatch) {
    return Number.parseFloat(percentMatch[1]) / 100;
  }

  const chinesePercentMatch = normalizedValue.match(/百分之([零〇一二两三四五六七八九十百千万\d点]+)/u);

  if (chinesePercentMatch) {
    const percentValue = parseLooseNumber(chinesePercentMatch[1]);

    if (percentValue !== null) {
      return percentValue / 100;
    }
  }

  const fractionalMatch = normalizedValue.match(/([0-9]+(?:\.[0-9]+)?)\s*\/\s*([0-9]+(?:\.[0-9]+)?)/u);

  if (fractionalMatch) {
    const numerator = Number.parseFloat(fractionalMatch[1]);
    const denominator = Number.parseFloat(fractionalMatch[2]);

    if (Number.isFinite(numerator) && Number.isFinite(denominator) && denominator > 0) {
      return numerator / denominator;
    }
  }

  const chineseFractionMatch = normalizedValue.match(
    /([零〇一二两三四五六七八九十百千万\d]+)分之([零〇一二两三四五六七八九十百千万\d]+)/u
  );

  if (chineseFractionMatch) {
    const denominator = parseLooseNumber(chineseFractionMatch[1]);
    const numerator = parseLooseNumber(chineseFractionMatch[2]);

    if (denominator && numerator) {
      return numerator / denominator;
    }
  }

  if (
    normalizedValue.includes('all') ||
    normalizedValue.includes('full') ||
    normalizedValue.includes('全部') ||
    normalizedValue.includes('全额')
  ) {
    return 1;
  }

  return null;
}

function parseParticipantAmountText(
  amountText: string | undefined,
  totalCents: number
): ParticipantAmountResolution {
  const trimmedAmountText = amountText?.trim() || '';

  if (!trimmedAmountText) {
    return { type: 'auto' };
  }

  const normalizedAmountText = trimmedAmountText.toLocaleLowerCase();

  if (
    normalizedAmountText.includes('rest') ||
    normalizedAmountText.includes('remaining') ||
    normalizedAmountText.includes('remainder') ||
    normalizedAmountText.includes('剩下') ||
    normalizedAmountText.includes('其余') ||
    normalizedAmountText.includes('剩余')
  ) {
    return { type: 'remainder' };
  }

  const ratio = parseFractionRatio(trimmedAmountText);

  if (ratio !== null) {
    const amountCents = Math.max(0, Math.round(totalCents * ratio));

    return {
      type: 'manual',
      amountCents,
      amountInput: centsToInput(amountCents),
    };
  }

  const normalizedAmount = normalizeAmountTextCandidate(trimmedAmountText);
  const sanitizedAmount = sanitizeAmountInput(normalizedAmount || trimmedAmountText);
  const amountCents = parseAmountInput(sanitizedAmount);

  if (sanitizedAmount) {
    return {
      type: 'manual',
      amountCents,
      amountInput: sanitizedAmount,
    };
  }

  return { type: 'auto' };
}

function applyIncludedMembers(entries: EditableAllocation[], includedMemberIds: Set<string>) {
  if (includedMemberIds.size === 0) {
    return entries;
  }

  return entries.map((entry) => ({
    ...entry,
    included: includedMemberIds.has(entry.memberId),
    isManual: false,
    amountCents: 0,
    amountInput: '',
  }));
}

function includeAllMembers(entries: EditableAllocation[]) {
  return entries.map((entry) => ({
    ...entry,
    included: true,
    isManual: false,
    amountCents: 0,
    amountInput: '',
  }));
}

function applyParticipantAmounts(
  entries: EditableAllocation[],
  participants: ResolvedParticipant[],
  totalCents: number
): AllocationApplicationResult {
  const remainingParticipants = [...participants];
  let preferredMemberId: string | undefined;

  const nextEntries = entries.map((entry) => {
    const matchedIndex = remainingParticipants.findIndex(
      (participant) => participant.memberId === entry.memberId && participant.amountText?.trim()
    );

    if (matchedIndex < 0) {
      return entry;
    }

    const matchedParticipant = remainingParticipants.splice(matchedIndex, 1)[0];
    const amountResolution = parseParticipantAmountText(matchedParticipant.amountText, totalCents);

    if (amountResolution.type === 'remainder') {
      preferredMemberId = entry.memberId;

      return {
        ...entry,
        included: true,
        isManual: false,
        amountCents: 0,
        amountInput: '',
      };
    }

    if (amountResolution.type === 'manual') {
      return {
        ...entry,
        included: true,
        isManual: true,
        amountCents: amountResolution.amountCents,
        amountInput: amountResolution.amountInput,
      };
    }

    return {
      ...entry,
      included: entry.included,
      isManual: false,
      amountCents: 0,
      amountInput: '',
    };
  });

  return {
    entries: nextEntries,
    preferredMemberId,
  };
}

export function buildBillDraftFromParsedExpense(
  draft: BillDraft,
  parsedBill: ParsedBillCreationDraft,
  members: Member[]
) {
  const totalInput = sanitizeAmountInput(parsedBill.totalAmountText || '');
  const totalCents = parseAmountInput(totalInput);
  const currentDate = parsedBill.billDate ?? Date.now();
  const nextDateParts = formatDateParts(currentDate);
  const resolvedPaidBy = resolveParticipantsToMembers(members, parsedBill.paidBy);
  const resolvedSharedBy = resolveParticipantsToMembers(members, parsedBill.sharedBy);
  const paidByMemberIds = new Set(resolvedPaidBy.map((entry) => entry.memberId));
  const sharedByMemberIds = new Set(resolvedSharedBy.map((entry) => entry.memberId));
  const nextPaymentApplication = applyParticipantAmounts(
    applyIncludedMembers(draft.payments, paidByMemberIds),
    resolvedPaidBy,
    totalCents
  );
  const nextShareApplication = applyParticipantAmounts(
    parsedBill.sharedBy.length === 0
      ? includeAllMembers(draft.shares)
      : applyIncludedMembers(draft.shares, sharedByMemberIds),
    resolvedSharedBy,
    totalCents
  );
  const nextPayments = rebalanceAllocations(
    nextPaymentApplication.entries,
    totalCents,
    nextPaymentApplication.preferredMemberId
  ).map((entry) => ({
    ...entry,
    amountInput: entry.included ? centsToInput(entry.amountCents) : '',
  }));
  const nextShares = rebalanceAllocations(
    nextShareApplication.entries,
    totalCents,
    nextShareApplication.preferredMemberId
  ).map((entry) => ({
    ...entry,
    amountInput: entry.included ? centsToInput(entry.amountCents) : '',
  }));

  return {
    ...draft,
    name: parsedBill.title?.trim() || draft.name,
    totalCents,
    totalInput,
    billDate: currentDate,
    billYearInput: nextDateParts.year,
    billMonthInput: nextDateParts.month,
    billDayInput: nextDateParts.day,
    payments: nextPayments,
    shares: nextShares,
  } satisfies BillDraft;
}

export function normalizeParsedBillToGroupMembers(
  parsedBill: ParsedBillCreationDraft,
  members: Member[]
) {
  const resolvedPaidBy = resolveParticipantsToMembers(members, parsedBill.paidBy);
  const resolvedSharedBy = resolveParticipantsToMembers(members, parsedBill.sharedBy);

  return {
    ...parsedBill,
    paidBy: resolvedPaidBy.map((entry) => ({
      name: entry.memberName,
      amountText: entry.amountText,
    })),
    sharedBy: resolvedSharedBy.map((entry) => ({
      name: entry.memberName,
      amountText: entry.amountText,
    })),
  } satisfies ParsedBillCreationDraft;
}
