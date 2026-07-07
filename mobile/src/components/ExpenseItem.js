import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CategoryBadge } from './CategoryChip';
import { useTheme } from '../theme/ThemeContext';
import { spacing } from '../theme/colors';
import { formatCurrency, formatDate } from '../utils/format';

export default function ExpenseItem({ expense, onLongPress }) {
  const { colors } = useTheme();

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
      onLongPress={onLongPress}
      delayLongPress={400}
    >
      <View style={styles.left}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {expense.title}
        </Text>
        <View style={styles.meta}>
          <CategoryBadge category={expense.category} />
          <View style={[styles.payBadge, { backgroundColor: colors.border }]}>
            <Ionicons
              name={expense.paymentMethod === 'card' ? 'card' : 'cash'}
              size={11}
              color={colors.textMuted}
            />
            <Text style={[styles.payText, { color: colors.textMuted }]}>
              {expense.paymentMethod === 'card' ? 'Card' : 'Cash'}
            </Text>
          </View>
          <Text style={[styles.date, { color: colors.textMuted }]}>
            {formatDate(expense.date)}
          </Text>
        </View>
      </View>
      <Text style={[styles.amount, { color: colors.text }]}>
        {formatCurrency(expense.amount)}
      </Text>
    </Pressable>
  );
}

export function IncomeItem({ income, onDelete }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { borderBottomColor: colors.border }]}>
      <View style={[styles.incomeIcon, { backgroundColor: colors.incomeLight }]}>
        <Ionicons name="arrow-down-circle" size={22} color={colors.income} />
      </View>
      <View style={styles.left}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {income.title}
        </Text>
        <Text style={[styles.date, { color: colors.textMuted }]}>
          {formatDate(income.date)}
          {income.vault ? ` · ${income.vault === 'bank' ? 'Bank' : 'Cash'}` : ''}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: colors.income }]}>
          +{formatCurrency(income.amount)}
        </Text>
        {onDelete && (
          <Pressable onPress={onDelete} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
  incomeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  left: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  payBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  payText: { fontSize: 10, fontWeight: '600' },
  date: {
    fontSize: 12,
  },
  right: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
  },
});
