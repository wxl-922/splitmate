import { createId } from '../lib/id';
import { useSplitmate } from '../state/SplitmateProvider';
import type { Person } from '../types';
import type { PersonInput } from './MemberSheet';
import { PeopleEditor } from './PeopleEditor';

type DraftPeopleEditorProps = {
  people: Person[];
  onChange: (people: Person[]) => void;
};

/** Edits the members of a group that has not been created yet. */
export function DraftPeopleEditor({ people, onChange }: DraftPeopleEditorProps) {
  const { copy } = useSplitmate();

  function handleSave({ id, name, avatar }: PersonInput) {
    if (!name) {
      return copy.alertMemberNameNeededBody;
    }

    const isDuplicate = people.some(
      (person) =>
        person.id !== id && person.name.toLocaleLowerCase() === name.toLocaleLowerCase()
    );

    if (isDuplicate) {
      return copy.alertDuplicateMemberNameBody;
    }

    onChange(
      id
        ? people.map((person) => (person.id === id ? { id, name, avatar } : person))
        : [...people, { id: createId('draft_member'), name, avatar }]
    );

    return null;
  }

  return (
    <PeopleEditor
      onRemove={(id) => onChange(people.filter((person) => person.id !== id))}
      onSave={handleSave}
      people={people}
    />
  );
}
