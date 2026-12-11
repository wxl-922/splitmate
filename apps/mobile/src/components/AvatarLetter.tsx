import { useReducer } from 'react';
import { Platform, StyleSheet, Text, type TextLayoutEvent } from 'react-native';

type AvatarLetterProps = {
  letter: string;
  fontSize: number;
};

// Letters with most of their weight on one side look off-center even when their box is
// exactly centered. How far to nudge them to the right, relative to the font size.
const OPTICAL_NUDGE: Record<string, number> = {
  B: 0.01,
  C: 0.015,
  D: 0.015,
  E: 0.01,
  F: 0.025,
  J: -0.03,
  K: 0.015,
  L: 0.03,
  P: 0.02,
  R: 0.01,
};

// Chinese characters fill a square centered this far above the baseline.
const SQUARE_CENTER = 0.38;
const FIRST_SQUARE_CHARACTER = 0x2e80;

// How far down to move each kind of character at each font size. Remembered, so that only
// the first avatar of a size is ever drawn before its position is known.
const verticalShifts = new Map<string, number>();

/** A single character whose visible shape, rather than its line of text, is centered. */
export function AvatarLetter({ letter, fontSize }: AvatarLetterProps) {
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  const isSquare = (letter.codePointAt(0) ?? 0) >= FIRST_SQUARE_CHARACTER;
  const key = `${isSquare ? 'square' : 'capital'}-${fontSize}`;
  const verticalShift = verticalShifts.get(key);

  function handleTextLayout({ nativeEvent }: TextLayoutEvent) {
    const line = nativeEvent.lines[0];

    if (!line || verticalShift !== undefined) {
      return;
    }

    const centerAboveBaseline = isSquare ? SQUARE_CENTER * fontSize : line.capHeight / 2;
    verticalShifts.set(key, line.height / 2 - (line.ascender - centerAboveBaseline));
    rerender();
  }

  return (
    <Text
      allowFontScaling={false}
      key={key}
      // Android leaves uneven space above and below; iOS centers characters on its own.
      onTextLayout={Platform.OS === 'android' ? handleTextLayout : undefined}
      style={[
        styles.letter,
        {
          fontSize,
          transform: [
            { translateX: (OPTICAL_NUDGE[letter] ?? 0) * fontSize },
            { translateY: verticalShift ?? 0 },
          ],
        },
      ]}
    >
      {letter}
    </Text>
  );
}

const styles = StyleSheet.create({
  letter: {
    color: '#FFFFFF',
    fontWeight: '700',
    includeFontPadding: false,
  },
});
