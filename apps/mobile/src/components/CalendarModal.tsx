import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  buildMonthGrid,
  formatDisplayDate,
  formatMonth,
  formatMonthLabel,
  isSameDay,
  toNoon,
  weekdayLabels,
} from '../lib/date';
import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles, useColors } from '../state/ThemeProvider';
import { HeaderIconButton } from './HeaderIconButton';

type CalendarModalProps = {
  value: number;
  onChange: (timestamp: number) => void;
  onClose: () => void;
};

/** Picking a day applies it and closes the calendar. */
export function CalendarModal({ value, onChange, onClose }: CalendarModalProps) {
  const colors = useColors();
  const styles = useStyles();
  const { language, copy } = useSplitmate();
  const [{ year, month }, setShown] = useState(() => {
    const date = new Date(value);

    return { year: date.getFullYear(), month: date.getMonth() };
  });
  // Tapping the title swaps the days for the months of a year, to reach distant dates.
  const [isPickingMonth, setIsPickingMonth] = useState(false);
  const now = Date.now();
  const title = isPickingMonth
    ? `${year}${language === 'zh' ? '年' : ''}`
    : formatMonth(toNoon(year, month, 1), language);

  function step(direction: 1 | -1) {
    const next = isPickingMonth
      ? new Date(year + direction, month, 1)
      : new Date(year, month + direction, 1);

    setShown({ year: next.getFullYear(), month: next.getMonth() });
  }

  function handlePick(timestamp: number) {
    // Bills of one day are ordered by time, so picking the same day again must not change it.
    if (!isSameDay(timestamp, value)) {
      onChange(timestamp);
    }

    onClose();
  }

  function handlePickToday() {
    const today = new Date();
    handlePick(toNoon(today.getFullYear(), today.getMonth(), today.getDate()));
  }

  function renderDay(day: number | null, index: number) {
    if (day === null) {
      return <View key={index} style={styles.dayCell} />;
    }

    const timestamp = toNoon(year, month, day);
    const isSelected = isSameDay(timestamp, value);
    const isToday = isSameDay(timestamp, now);

    return (
      <Pressable
        accessibilityLabel={formatDisplayDate(timestamp, language)}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        key={index}
        onPress={() => handlePick(timestamp)}
        style={styles.dayCell}
      >
        <View
          style={[
            styles.day,
            isToday ? styles.dayToday : null,
            isSelected ? styles.selected : null,
          ]}
        >
          <Text style={[styles.dayLabel, isSelected ? styles.selectedLabel : null]}>{day}</Text>
        </View>
      </Pressable>
    );
  }

  function renderMonth(_: unknown, index: number) {
    const selectedDate = new Date(value);
    const isSelected = selectedDate.getFullYear() === year && selectedDate.getMonth() === index;

    return (
      <Pressable
        accessibilityLabel={formatMonth(toNoon(year, index, 1), language)}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        key={index}
        onPress={() => {
          setShown({ year, month: index });
          setIsPickingMonth(false);
        }}
        style={styles.monthCell}
      >
        <View style={[styles.month, isSelected ? styles.selected : null]}>
          <Text style={[styles.dayLabel, isSelected ? styles.selectedLabel : null]}>
            {formatMonthLabel(toNoon(year, index, 1), language)}
          </Text>
        </View>
      </Pressable>
    );
  }

  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible
    >
      <View style={styles.backdrop}>
        <Pressable accessible={false} onPress={onClose} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={styles.card}>
          <View style={styles.header}>
            <HeaderIconButton
              icon="chevron-back"
              label={isPickingMonth ? copy.previousYear : copy.previousMonth}
              onPress={() => step(-1)}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isPickingMonth }}
              onPress={() => setIsPickingMonth(!isPickingMonth)}
              style={styles.titleButton}
            >
              <Text style={styles.title}>{title}</Text>
              <Ionicons
                color={colors.textMuted}
                name={isPickingMonth ? 'chevron-up' : 'chevron-down'}
                size={16}
              />
            </Pressable>
            <HeaderIconButton
              icon="chevron-forward"
              label={isPickingMonth ? copy.nextYear : copy.nextMonth}
              onPress={() => step(1)}
            />
          </View>
          {isPickingMonth ? (
            <View style={styles.grid}>{Array.from({ length: 12 }).map(renderMonth)}</View>
          ) : (
            <View style={styles.grid}>
              {weekdayLabels(language).map((label, index) => (
                <Text key={index} style={styles.weekday}>
                  {label}
                </Text>
              ))}
              {buildMonthGrid(year, month).map(renderDay)}
            </View>
          )}
          <View style={styles.footer}>
            <Pressable accessibilityRole="button" onPress={handlePickToday} style={styles.link}>
              <Text style={styles.linkLabel}>{copy.today}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.link}>
              <Text style={styles.linkLabel}>{copy.cancel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const WEEKDAY_HEIGHT = 28;
const DAY_HEIGHT = 44;
const DAY_SIZE = 40;
// Just under a seventh and a third, so rounding never pushes the last one to the next line.
const DAY_WIDTH = '14.28%';
const MONTH_WIDTH = '33.33%';
// Six weeks, the most a month can span, so the arrows stay put from month to month.
const GRID_HEIGHT = WEEKDAY_HEIGHT + DAY_HEIGHT * 6;

const useStyles = createThemedStyles((colors) => ({
  backdrop: {
    alignItems: 'center',
    backgroundColor: colors.backdrop,
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    gap: 8,
    maxWidth: 400,
    paddingBottom: 8,
    paddingHorizontal: 14,
    paddingTop: 14,
    width: '100%',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  titleButton: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    height: 44,
    justifyContent: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  grid: {
    alignContent: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    height: GRID_HEIGHT,
  },
  weekday: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    height: WEEKDAY_HEIGHT,
    textAlign: 'center',
    width: DAY_WIDTH,
  },
  dayCell: {
    alignItems: 'center',
    height: DAY_HEIGHT,
    justifyContent: 'center',
    width: DAY_WIDTH,
  },
  day: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: DAY_SIZE / 2,
    borderWidth: 1.5,
    height: DAY_SIZE,
    justifyContent: 'center',
    width: DAY_SIZE,
  },
  dayToday: {
    borderColor: colors.textMuted,
  },
  dayLabel: {
    color: colors.text,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
  monthCell: {
    alignItems: 'center',
    height: GRID_HEIGHT / 4,
    justifyContent: 'center',
    width: MONTH_WIDTH,
  },
  month: {
    alignItems: 'center',
    borderRadius: 16,
    height: 52,
    justifyContent: 'center',
    width: '88%',
  },
  selected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  selectedLabel: {
    color: colors.onAccent,
    fontWeight: '900',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  link: {
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    minWidth: 64,
    paddingHorizontal: 10,
  },
  linkLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
}));
