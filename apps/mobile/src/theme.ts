// Yellow marks actions and anything still pending. Blue and orange are reserved
// for receivable and payable amounts so a color never means two things.
export const colors = {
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
  receivable: '#62D6E8',
  payable: '#FFA15C',
  danger: '#FF8F85',
  backdrop: 'rgba(6, 10, 20, 0.7)',
};

// Screens narrower than this need tighter columns.
export const NARROW_WIDTH = 340;
