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
  /** The name as the model wrote it, normalized, to spot the same person listed twice. */
  rawName?: string;
};

function normalizeLooseText(value: string) {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[\s,，。.!?！？:：'"`~\-_/\\()（）[\]【】{}]+/g, '');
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

// Exact names, and names contained in or containing a member's name ("Michael" → "Michael Chen").
// Sharing a few letters is not enough: "Amy" must not become "Mary". The model is asked to return
// full member names already, so this only has to catch small differences.
const MIN_NAME_MATCH_SCORE = 700;

const PLAIN_AMOUNT = /^\d+(?:\.\d+)?$/u;

/** Two amounts for one person: added up when both are plain numbers, otherwise the first one. */
function mergeAmountTexts(first: string | undefined, second: string | undefined) {
  if (!first?.trim() || !second?.trim()) {
    return first?.trim() ? first : second;
  }

  if (!PLAIN_AMOUNT.test(first.trim()) || !PLAIN_AMOUNT.test(second.trim())) {
    return first;
  }

  return centsToInput(parseAmountInput(first) + parseAmountInput(second))
    .replace(/\.00$/u, '')
    .replace(/(\.\d)0$/u, '$1');
}

function findBestMember(members: Member[], rawName: string) {
  let bestMember: Member | undefined;
  let bestScore = -1;

  for (const member of members) {
    const score = getNameMatchScore(member.name, rawName);

    if (score > bestScore) {
      bestScore = score;
      bestMember = member;
    }
  }

  return bestScore >= MIN_NAME_MATCH_SCORE ? bestMember : undefined;
}

export function resolveParticipantsToMembers(
  members: Member[],
  participants: ParsedExpenseParticipant[]
) {
  const resolvedParticipants: ResolvedParticipant[] = [];

  for (const participant of participants) {
    const rawName = participant.name.trim();

    if (!rawName) {
      continue;
    }

    // The same person listed twice ("张三 30", "张三 20") is one person who paid 50.
    const repeated = resolvedParticipants.find((entry) => entry.rawName === normalizeLooseText(rawName));

    if (repeated) {
      repeated.amountText = mergeAmountTexts(repeated.amountText, participant.amountText);
      continue;
    }

    const takenIds = new Set(resolvedParticipants.map((entry) => entry.memberId));
    const matchedMember = findBestMember(
      members.filter((member) => !takenIds.has(member.id)),
      rawName
    );

    if (matchedMember) {
      resolvedParticipants.push({
        memberId: matchedMember.id,
        memberName: matchedMember.name,
        amountText: participant.amountText,
        rawName: normalizeLooseText(rawName),
      });
    }
  }

  return resolvedParticipants.map(({ rawName: _rawName, ...entry }) => entry);
}

/** Cents for an amount the model gave (always a plain number such as "33.34"), or null for none. */
function parseParticipantAmountCents(amountText: string | undefined) {
  const sanitizedAmount = sanitizeAmountInput(amountText?.trim() || '');

  return sanitizedAmount ? parseAmountInput(sanitizedAmount) : null;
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

/** Marks the people the model gave an amount as manual, with that amount; the rest stay automatic. */
function applyParticipantAmounts(entries: EditableAllocation[], participants: ResolvedParticipant[]) {
  const amountsByMemberId = new Map(
    participants.map((participant) => [
      participant.memberId,
      parseParticipantAmountCents(participant.amountText),
    ])
  );

  return entries.map((entry) => {
    const amountCents = amountsByMemberId.get(entry.memberId);

    if (amountCents === undefined || amountCents === null) {
      return entry;
    }

    return {
      ...entry,
      included: true,
      isManual: true,
      amountCents,
      amountInput: centsToInput(amountCents),
    };
  });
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
  const paymentEntries = applyParticipantAmounts(
    applyIncludedMembers(draft.payments, paidByMemberIds),
    resolvedPaidBy
  );
  const shareEntries = applyParticipantAmounts(
    parsedBill.sharedBy.length === 0
      ? includeAllMembers(draft.shares)
      : applyIncludedMembers(draft.shares, sharedByMemberIds),
    resolvedSharedBy
  );
  // Amounts the model gave stay as they are; only people it left without one are filled in.
  const nextPayments = rebalanceAllocations(paymentEntries, totalCents).map((entry) => ({
    ...entry,
    amountInput: entry.included ? centsToInput(entry.amountCents) : '',
  }));
  const nextShares = rebalanceAllocations(shareEntries, totalCents).map((entry) => ({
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
