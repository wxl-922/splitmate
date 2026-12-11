export const AVATAR_OPTIONS = ['🐶', '🐱', '🐰', '🐼', '🐯', '🦊', '🐸', '🐵'];

// Backgrounds for letter avatars, all dark enough for a white letter. Yellow, cyan and
// bright orange are left out because they already mean something elsewhere in the app.
export const AVATAR_COLORS = {
  blue: '#3F7BFA',
  teal: '#12919A',
  green: '#1FA36A',
  terracotta: '#C9684A',
  red: '#EE5465',
  pink: '#E0489A',
  purple: '#B04FE0',
  violet: '#7C5CF0',
} as const;

export type AvatarColor = keyof typeof AVATAR_COLORS;
