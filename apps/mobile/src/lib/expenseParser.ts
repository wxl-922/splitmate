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
    payments: nextPayments,
    shares: nextShares,
  } satisfies BillDraft;
}
