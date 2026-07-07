import { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '../components/Card';
import ScreenHeader from '../components/ScreenHeader';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';
import { formatCurrency } from '../utils/format';

export default function ExpenseCalculatorScreen({ navigation, route }) {
  const { colors } = useTheme();
  const summary = route.params?.summary || {};
  const [plannedAmount, setPlannedAmount] = useState('');

  const amount = parseFloat(plannedAmount) || 0;
  const daysRemaining = summary.daysRemaining || 0;
  const income = summary.income || 0;
  const totalSpent = summary.totalSpent || 0;
  const totalSaved = summary.totalSaved || 0;

  const current = useMemo(() => {
    const left = income - totalSpent - totalSaved;
    const daily = daysRemaining > 0 ? left / daysRemaining : left;
    return { left, daily };
  }, [income, totalSpent, totalSaved, daysRemaining]);

  const after = useMemo(() => {
    const left = income - totalSpent - amount - totalSaved;
    const daily = daysRemaining > 0 ? left / daysRemaining : left;
    return { left, daily };
  }, [income, totalSpent, totalSaved, daysRemaining, amount]);

  const dailyDrop = current.daily - after.daily;
  const isAffordable = after.left >= 0 && after.daily >= 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader navigation={navigation} title="Calculator" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <LinearGradient
          colors={[colors.gradientStart, colors.gradientEnd]}
          style={styles.inputCard}
        >
          <Text style={styles.inputLabel}>Planned expense</Text>
          <TextInput
            style={styles.input}
            placeholder="Rs. 0"
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={plannedAmount}
            onChangeText={setPlannedAmount}
            keyboardType="decimal-pad"
            autoFocus
          />
        </LinearGradient>

        {amount > 0 && (
          <>
            <Card style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <Ionicons
                  name={isAffordable ? 'checkmark-circle' : 'alert-circle'}
                  size={28}
                  color={isAffordable ? colors.success : colors.danger}
                />
                <Text style={[styles.resultTitle, { color: colors.text }]}>
                  {isAffordable ? 'Affordable' : 'Over budget'}
                </Text>
              </View>
            </Card>

            <Card style={styles.compareCard}>
              <Text style={[styles.compareTitle, { color: colors.text }]}>Daily allowance</Text>

              <View style={styles.compareRow}>
                <Text style={{ color: colors.textSecondary }}>Now</Text>
                <Text style={[styles.compareValue, { color: colors.success }]}>
                  {formatCurrency(current.daily)}/day
                </Text>
              </View>

              <View style={styles.arrowRow}>
                <Ionicons name="arrow-down" size={20} color={colors.textMuted} />
              </View>

              <View style={styles.compareRow}>
                <Text style={{ color: colors.textSecondary }}>After</Text>
                <Text
                  style={[
                    styles.compareValue,
                    { color: after.daily < 0 ? colors.danger : colors.primary },
                  ]}
                >
                  {formatCurrency(after.daily)}/day
                </Text>
              </View>

              {dailyDrop !== 0 && (
                <View style={[styles.impactBox, { backgroundColor: colors.primaryLight }]}>
                  <Text style={[styles.impactAmount, { color: colors.primary }]}>
                    {formatCurrency(Math.abs(dailyDrop))}/day
                  </Text>
                </View>
              )}
            </Card>

            <Card style={styles.breakdown}>
              {[
                { label: 'Income', value: income },
                { label: 'Spent', value: totalSpent },
                { label: 'This expense', value: amount, highlight: true },
                ...(totalSaved > 0 ? [{ label: 'Savings', value: totalSaved, deduct: true }] : []),
              ].map((row) => (
                <View key={row.label} style={[styles.breakdownRow, { borderBottomColor: colors.border }]}>
                  <Text style={{ color: colors.textSecondary }}>{row.label}</Text>
                  <Text
                    style={{
                      fontWeight: '600',
                      color: row.highlight ? colors.danger : colors.text,
                    }}
                  >
                    {row.highlight || row.deduct ? '− ' : ''}{formatCurrency(row.value)}
                  </Text>
                </View>
              ))}
              <View style={styles.breakdownTotal}>
                <Text style={[styles.totalLabel, { color: colors.text }]}>Remaining</Text>
                <Text
                  style={[
                    styles.totalValue,
                    { color: after.left < 0 ? colors.danger : colors.primary },
                  ]}
                >
                  {formatCurrency(after.left)}
                </Text>
              </View>
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.md, paddingBottom: spacing.xl },
  inputCard: { borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', marginBottom: spacing.md },
  inputLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  input: { fontSize: 42, fontWeight: '800', color: '#fff', textAlign: 'center', width: '100%', marginTop: spacing.sm },
  resultCard: { marginBottom: spacing.md },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  resultTitle: { fontSize: 17, fontWeight: '700' },
  compareCard: { marginBottom: spacing.md },
  compareTitle: { fontSize: 16, fontWeight: '700', marginBottom: spacing.md },
  compareRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm },
  compareValue: { fontSize: 20, fontWeight: '800' },
  arrowRow: { alignItems: 'center', paddingVertical: 4 },
  impactBox: { marginTop: spacing.md, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  impactAmount: { fontSize: 22, fontWeight: '800' },
  breakdown: { marginBottom: spacing.md },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1 },
  breakdownTotal: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: spacing.md, marginTop: spacing.sm },
  totalLabel: { fontSize: 15, fontWeight: '700' },
  totalValue: { fontSize: 15, fontWeight: '800' },
});
