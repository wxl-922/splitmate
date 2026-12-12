import { AVATAR_COLORS, type AvatarColor } from '../constants';

// An avatar is stored as text: either an emoji, or "letter:<color>" for the first
// letter of the member's name. The letter itself isn't stored, so it follows renames.
const LETTER_PREFIX = 'letter:';

export function createLetterAvatar(color: AvatarColor) {
  return `${LETTER_PREFIX}${color}`;
}

/** The background of a letter avatar, or null when the avatar is an emoji. */
export function getAvatarBackground(avatar: string) {
  // Nothing stored means the default avatar: the initial on blue.
  if (!avatar.trim()) {
    return AVATAR_COLORS.blue;
  }

  if (!avatar.startsWith(LETTER_PREFIX)) {
    return null;
  }

  const color = avatar.slice(LETTER_PREFIX.length);

  return Object.hasOwn(AVATAR_COLORS, color)
    ? AVATAR_COLORS[color as AvatarColor]
    : AVATAR_COLORS.blue;
}

export function getAvatarLetter(name: string) {
  // Spreading keeps characters outside the basic plane, such as emoji, in one piece.
  return [...name.trim()][0]?.toUpperCase() ?? '';
}

/** What new members start with. */
export const DEFAULT_AVATAR = createLetterAvatar('blue');
