import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';

import { NameField } from './NameField';
import { PrimaryButton } from './PrimaryButton';
import { ScreenScaffold } from './ScreenScaffold';
import { SettingsList, SettingsRow } from './SettingsList';

type GroupSettingsFormProps = {
  name: string;
  namePlaceholder: string;
  saveLabel: string;
  deleteLabel: string;
  onRename: (name: string) => void;
  onDelete: () => void;
  children?: ReactNode;
};

export function GroupSettingsForm({
  name,
  namePlaceholder,
  saveLabel,
  deleteLabel,
  onRename,
  onDelete,
  children,
}: GroupSettingsFormProps) {
  const [nameInput, setNameInput] = useState(name);

  useEffect(() => {
    setNameInput(name);
  }, [name]);

  return (
    <ScreenScaffold>
      <NameField onChangeText={setNameInput} placeholder={namePlaceholder} value={nameInput} />
      {nameInput.trim() === name ? null : (
        <PrimaryButton label={saveLabel} onPress={() => onRename(nameInput)} />
      )}
      {children}
      <SettingsList>
        <SettingsRow danger icon="trash-outline" label={deleteLabel} onPress={onDelete} />
      </SettingsList>
    </ScreenScaffold>
  );
}
