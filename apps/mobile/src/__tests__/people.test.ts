import { describe, expect, it } from 'vitest';

import { DEFAULT_AVATAR, getAvatarBackground } from '../lib/avatar';
import { AVATAR_COLORS } from '../constants';
import {
  findDraftPersonError,
  isSameName,
  isGroupInList,
  isManuallyAddedPerson,
  togglePeopleFromGroup,
  uniquePeople,
} from '../lib/people';
import type { Person } from '../types';

const errors = { nameNeeded: 'name needed', duplicate: 'duplicate' };

function person(id: string, name: string, avatar = ''): Person {
  return { id, name, avatar };
}

describe('isSameName', () => {
  it('ignores case, surrounding spaces, and accents written either way', () => {
    expect(isSameName(' Alice ', 'alice')).toBe(true);
    expect(isSameName('Émile', 'émile')).toBe(true);
    // "é" typed as one character and as "e" + combining accent.
    expect(isSameName('émile', 'émile')).toBe(true);
    expect(isSameName('Alice', 'Alicia')).toBe(false);
  });
});

describe('uniquePeople (new group members)', () => {
  it('drops repeated and empty names and trims the rest', () => {
    expect(
      uniquePeople([
        person('1', 'Alice', '🐶'),
        person('2', 'alice'),
        person('3', ' Alice '),
        person('4', '   '),
        person('5', ''),
        person('6', ' Bob '),
      ])
    ).toEqual([
      { name: 'Alice', avatar: '🐶' },
      { name: 'Bob', avatar: '' },
    ]);
  });

  it('keeps an empty list empty', () => {
    expect(uniquePeople([])).toEqual([]);
  });
});

describe('findDraftPersonError (members of a group being created)', () => {
  const people = [person('1', 'Alice'), person('2', 'Bob')];

  it('needs a name', () => {
    expect(findDraftPersonError(people, { name: '  ' }, errors)).toBe('name needed');
  });

  it('refuses a name already in the list, whatever the case or spacing', () => {
    expect(findDraftPersonError(people, { name: ' ALICE ' }, errors)).toBe('duplicate');
  });

  it('lets a person keep their own name while editing', () => {
    expect(findDraftPersonError(people, { id: '1', name: 'alice' }, errors)).toBeNull();
  });

  it('accepts a new name', () => {
    expect(findDraftPersonError(people, { name: 'Cara' }, errors)).toBeNull();
  });
});

describe('togglePeopleFromGroup (adding a saved group)', () => {
  const roommates = [person('r1', 'Alice'), person('r2', 'Bob')];
  const coworkers = [person('c1', 'bob'), person('c2', 'Cara')];

  it('adds a saved group without repeating names already there', () => {
    const afterRoommates = togglePeopleFromGroup([], roommates);
    const afterBoth = togglePeopleFromGroup(afterRoommates, coworkers);

    expect(afterBoth.map((entry) => entry.name)).toEqual(['Alice', 'Bob', 'Cara']);
  });

  it('removes a saved group that was fully added', () => {
    const added = togglePeopleFromGroup([person('x', 'Dan')], roommates);

    expect(togglePeopleFromGroup(added, roommates).map((entry) => entry.name)).toEqual(['Dan']);
  });

  it('keeps a shared person when one of two added groups is taken out', () => {
    const both = togglePeopleFromGroup(togglePeopleFromGroup([], roommates), coworkers);
    const withoutCoworkers = togglePeopleFromGroup(both, coworkers, [roommates]);

    expect(withoutCoworkers.map((entry) => entry.name)).toEqual(['Alice', 'Bob']);
  });

  it('takes the shared person out once no added group needs them', () => {
    const both = togglePeopleFromGroup(togglePeopleFromGroup([], roommates), coworkers);
    const withoutCoworkers = togglePeopleFromGroup(both, coworkers, [roommates]);
    const withoutBoth = togglePeopleFromGroup(withoutCoworkers, roommates, []);

    expect(withoutBoth).toEqual([]);
  });

  it('keeps a person added by hand when a group with the same name is taken out', () => {
    const manualBob = person('draft_member_abc_123', 'bob');
    const added = togglePeopleFromGroup([manualBob], roommates);

    expect(added.map((entry) => entry.id)).toEqual(['draft_member_abc_123', 'r1']);

    const removed = togglePeopleFromGroup(added, roommates);

    expect(removed).toEqual([manualBob]);
  });

  it('keeps a person added by hand after they are renamed', () => {
    const added = togglePeopleFromGroup([person('draft_member_abc_123', 'Dan')], roommates);
    const renamed = added.map((entry) =>
      entry.id === 'draft_member_abc_123' ? { ...entry, name: 'Daniel' } : entry
    );

    expect(togglePeopleFromGroup(renamed, roommates).map((entry) => entry.name)).toEqual(['Daniel']);
  });

  it('still takes out a group-added person whose avatar was changed', () => {
    const added = togglePeopleFromGroup([], roommates).map((entry) =>
      entry.id === 'r2' ? { ...entry, avatar: 'letter:red' } : entry
    );

    expect(togglePeopleFromGroup(added, roommates)).toEqual([]);
  });

  describe('after someone from the group is renamed', () => {
    const renamedList = () =>
      togglePeopleFromGroup([], roommates).map((entry) =>
        entry.id === 'r2' ? { ...entry, name: 'Robert' } : entry
      );

    it('no longer counts the group as added', () => {
      expect(isGroupInList(renamedList(), roommates)).toBe(false);
    });

    it('adds the original name back under a new id', () => {
      const readded = togglePeopleFromGroup(renamedList(), roommates);
      const ids = readded.map((entry) => entry.id);

      expect(readded.map((entry) => entry.name)).toEqual(['Alice', 'Robert', 'Bob']);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids[2]).not.toBe('r2');
      expect(isManuallyAddedPerson(readded[2])).toBe(false);
    });

    it('keeps the renamed person when the group is taken out again', () => {
      const readded = togglePeopleFromGroup(renamedList(), roommates);
      const removed = togglePeopleFromGroup(readded, roommates);

      expect(removed.map((entry) => [entry.id, entry.name])).toEqual([['r2', 'Robert']]);
    });
  });

  it('does nothing for an empty saved group', () => {
    const current = [person('x', 'Dan')];

    expect(togglePeopleFromGroup(current, [])).toEqual(current);
  });
});

describe('default avatar', () => {
  it('shows an empty stored avatar as the blue letter avatar', () => {
    expect(getAvatarBackground('')).toBe(AVATAR_COLORS.blue);
    expect(getAvatarBackground(DEFAULT_AVATAR)).toBe(AVATAR_COLORS.blue);
  });
});
