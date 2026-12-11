export type ThemeName = 'light' | 'dark';

// Yellow marks actions and anything still pending. Blue and orange are reserved
// for receivable and payable amounts so a color never means two things.
const darkColors = {
  background: '#121A2E',
  sunken: '#0C1222',
  surface: '#1E2945',
  raised: '#2C3960',
  line: '#3A4870',
  text: '#F3F6FC',
  textSoft: '#C6D0E6',
  textMuted: '#A3B0CC',
  accent: '#FFE066',
  onAccent: '#121A2E',
  /** The accent as text, icons and outlines, which yellow is too pale for on white. */
  accentInk: '#FFE066',
  receivable: '#62D6E8',
  payable: '#FFA15C',
  danger: '#FF8F85',
  backdrop: 'rgba(6, 10, 20, 0.7)',
};

export type Colors = typeof darkColors;

const lightColors: Colors = {
  background: '#F0F3FA',
  sunken: '#E2E7F2',
  surface: '#FFFFFF',
  raised: '#E6EBF6',
  line: '#BFC8DC',
  text: '#121A2E',
  textSoft: '#3A4663',
  textMuted: '#56627F',
  accent: '#FFD83D',
  onAccent: '#121A2E',
  accentInk: '#7D5F00',
  receivable: '#0A6F82',
  payable: '#B34A00',
  danger: '#C62F2A',
  backdrop: 'rgba(18, 26, 46, 0.45)',
};

export const palettes: Record<ThemeName, Colors> = {
  light: lightColors,
  dark: darkColors,
};

// Screens narrower than this need tighter columns.
export const NARROW_WIDTH = 340;
