import { describe, expect, it } from 'vitest';

import { AVATAR_COLORS } from '../constants';
import { createLetterAvatar, getAvatarBackground, getAvatarLetter } from '../lib/avatar';

describe('letter avatars', () => {
  it('uses the first letter of the name', () => {
    expect(getAvatarLetter('alice')).toBe('A');
    expect(getAvatarLetter('  bob')).toBe('B');
    expect(getAvatarLetter('张三')).toBe('张');
    expect(getAvatarLetter('🎉party')).toBe('🎉');
    expect(getAvatarLetter('  ')).toBe('');
  });

  it('reads back the chosen color', () => {
    expect(getAvatarBackground(createLetterAvatar('green'))).toBe(AVATAR_COLORS.green);
  });

  it('falls back to a color it knows', () => {
    expect(getAvatarBackground('letter:plaid')).toBe(AVATAR_COLORS.blue);
    expect(getAvatarBackground('letter:toString')).toBe(AVATAR_COLORS.blue);
  });

  it('leaves emoji avatars alone', () => {
    expect(getAvatarBackground('🐶')).toBeNull();
  });
});
