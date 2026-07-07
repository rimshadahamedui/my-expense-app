import { useRef, useEffect, useCallback } from 'react';
import {
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Text,
} from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';
import { getMonthName } from '../utils/format';

const CHIP_WIDTH = 76;
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SIDE_PADDING = (SCREEN_WIDTH - CHIP_WIDTH) / 2;

export default function MonthPicker({ month, onMonthChange }) {
  const { colors } = useTheme();
  const listRef = useRef(null);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  const scrollToMonth = useCallback((m, animated = true) => {
    listRef.current?.scrollToIndex({
      index: m - 1,
      animated,
      viewPosition: 0.5,
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => scrollToMonth(month, false), 100);
    return () => clearTimeout(timer);
  }, [month, scrollToMonth]);

  return (
    <FlatList
      ref={listRef}
      horizontal
      data={months}
      keyExtractor={(m) => String(m)}
      showsHorizontalScrollIndicator={false}
      snapToInterval={CHIP_WIDTH}
      decelerationRate="fast"
      style={styles.list}
      contentContainerStyle={{ paddingHorizontal: SIDE_PADDING }}
      initialScrollIndex={month - 1}
      getItemLayout={(_, index) => ({
        length: CHIP_WIDTH,
        offset: CHIP_WIDTH * index,
        index,
      })}
      onScrollToIndexFailed={({ index }) => {
        setTimeout(() => scrollToMonth(index + 1, false), 150);
      }}
      onMomentumScrollEnd={(e) => {
        const index = Math.round(e.nativeEvent.contentOffset.x / CHIP_WIDTH);
        const nextMonth = months[Math.min(Math.max(index, 0), 11)];
        if (nextMonth !== month) onMonthChange(nextMonth);
      }}
      renderItem={({ item: m }) => {
        const selected = m === month;
        return (
          <TouchableOpacity
            onPress={() => {
              onMonthChange(m);
              scrollToMonth(m);
            }}
            style={[styles.chip, { width: CHIP_WIDTH }]}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color: selected ? '#fff' : colors.textSecondary,
                  backgroundColor: selected ? colors.primary : colors.surface,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
            >
              {getMonthName(m).slice(0, 3)}
            </Text>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { marginBottom: spacing.md },
  chip: { alignItems: 'center', justifyContent: 'center' },
  chipText: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    minWidth: 60,
    textAlign: 'center',
    overflow: 'hidden',
    fontSize: 13,
    fontWeight: '600',
  },
});
