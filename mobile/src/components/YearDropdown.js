import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ActionSheet from './ActionSheet';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';

const START_YEAR = 2024;

function getYearOptions() {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = currentYear; y >= START_YEAR; y -= 1) {
    years.push(y);
  }
  return years;
}

export default function YearDropdown({ year, onChange }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const years = getYearOptions();

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        style={[styles.trigger, { backgroundColor: colors.surface, borderColor: colors.border }]}
        activeOpacity={0.7}
      >
        <Text style={[styles.yearText, { color: colors.text }]}>{year}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
      </TouchableOpacity>

      <ActionSheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Select year"
        actions={years.map((y) => ({
          label: String(y),
          onPress: () => onChange(y),
        }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  yearText: { fontSize: 15, fontWeight: '700' },
});
