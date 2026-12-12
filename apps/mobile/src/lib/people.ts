import { createId } from './id';
import type { Person } from '../types';

/** How names are compared for duplicates: trimmed, case-insensitive, accents in one form. */
export function normalizePersonName(name: string) {
  return name.trim().normalize('NFC').toLocaleLowerCase();
}

export function isSameName(left: string, right: string) {
  return normalizePersonName(left) === normalizePersonName(right);
}

/** The members to create for a new group: names trimmed, empty and repeated names left out. */
export function uniquePeople(people: Pick<Person, 'name' | 'avatar'>[]) {
  const seen = new Set<string>();
  const unique: Pick<Person, 'name' | 'avatar'>[] = [];

  for (const { name, avatar } of people) {
    const key = normalizePersonName(name);

    if (!key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    unique.push({ name: name.trim(), avatar });
  }

  return unique;
}

/** Why a person cannot be added to (or renamed in) a list that is not saved yet, or null. */
export function findDraftPersonError(
  people: Person[],
  input: { id?: string; name: string },
  errors: { nameNeeded: string; duplicate: string }
) {
  if (!input.name.trim()) {
    return errors.nameNeeded;
  }

  return people.some((person) => person.id !== input.id && isSameName(person.name, input.name))
    ? errors.duplicate
    : null;
}

/** Id prefix of people typed in by hand (see DraftPeopleEditor); people from a saved group keep its ids. */
export const MANUAL_PERSON_ID_PREFIX = 'draft_member_';

export function isManuallyAddedPerson(person: Pick<Person, 'id'>) {
  return person.id.startsWith(MANUAL_PERSON_ID_PREFIX);
}

/** Whether every member of a saved group is already in the list, by name. */
export function isGroupInList(current: Person[], groupPeople: Person[]) {
  return groupPeople.every((member) => current.some((person) => isSameName(person.name, member.name)));
}

/**
 * Adds a saved group's people to a list, or takes them out again if they are all in it already.
 * Only names count: renaming someone who came from a group detaches them from it, so the group no
 * longer shows as added and taking it out leaves them alone. Adding the group again brings the
 * original name back under a new id, so the two entries never share an id.
 * Taking a group out keeps anyone who also belongs to `otherAddedGroups` (the other saved groups
 * that are still added) and never removes people added by hand.
 */
export function togglePeopleFromGroup(
  current: Person[],
  groupPeople: Person[],
  otherAddedGroups: Person[][] = []
) {
  if (groupPeople.length === 0) {
    return current;
  }

  if (isGroupInList(current, groupPeople)) {
    const stillNeeded = otherAddedGroups.flat();

    return current.filter(
      (person) =>
        isManuallyAddedPerson(person) ||
        !groupPeople.some((member) => isSameName(person.name, member.name)) ||
        stillNeeded.some((member) => isSameName(person.name, member.name))
    );
  }

  const next = [...current];

  for (const { id, name, avatar } of groupPeople) {
    if (next.some((person) => isSameName(person.name, name))) {
      continue;
    }

    const idTaken = next.some((person) => person.id === id);
    next.push({ id: idTaken ? createId(id) : id, name, avatar });
  }

  return next;
}
