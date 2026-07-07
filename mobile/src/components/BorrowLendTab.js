import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '../components/Card';
import { api } from '../api/client';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';
import { formatCurrency } from '../utils/format';
import { confirmAction, alertError } from '../utils/confirm';

export default function BorrowLendTab() {
  const { colors } = useTheme();
  const [borrowData, setBorrowData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [borrowType, setBorrowType] = useState('borrowed');
  const [personName, setPersonName] = useState('');
  const [borrowAmount, setBorrowAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      const borrow = await api.getBorrowLend();
      setBorrowData(borrow);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { loadData(); }, []));

  const handleAdd = async () => {
    if (!personName.trim()) {
      alertError('Name required', 'Enter person name.');
      return;
    }
    const amount = parseFloat(borrowAmount);
    if (!amount || amount <= 0) {
      alertError('Invalid amount', 'Enter valid amount.');
      return;
    }
    setSaving(true);
    try {
      await api.createBorrowLend({
        type: borrowType,
        personName: personName.trim(),
        amount,
      });
      setPersonName('');
      setBorrowAmount('');
      loadData();
    } catch (err) {
      alertError('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSettle = (id) => {
    confirmAction('Mark settled', 'Mark this as settled?', async () => {
      try {
        await api.settleBorrowLend(id);
        loadData();
      } catch (err) {
        alertError('Error', err.message);
      }
    });
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const activeRecords = borrowData?.records?.filter((r) => !r.settled) ?? [];

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.typeRow}>
          {['borrowed', 'lent'].map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setBorrowType(t)}
              style={[
                styles.typeBtn,
                {
                  backgroundColor: borrowType === t ? colors.primary : colors.surface,
                  borderColor: borrowType === t ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: borrowType === t ? '#fff' : colors.text, fontWeight: '600' }}>
                {t === 'borrowed' ? 'I borrowed' : 'I lent'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>Person</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
          placeholder="Who?"
          placeholderTextColor={colors.textMuted}
          value={personName}
          onChangeText={setPersonName}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Amount (Rs.)</Text>
        <TextInput
          style={[styles.input, styles.amountInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
          placeholder="0"
          placeholderTextColor={colors.textMuted}
          value={borrowAmount}
          onChangeText={setBorrowAmount}
          keyboardType="decimal-pad"
        />

        <TouchableOpacity onPress={handleAdd} disabled={saving} activeOpacity={0.85}>
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.saveBtn, saving && { opacity: 0.7 }]}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={22} color="#fff" />
                <Text style={styles.saveBtnText}>Save</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <Card style={styles.listCard}>
          <View style={styles.borrowSummary}>
            <View style={styles.borrowBox}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>I owe</Text>
              <Text style={[styles.summaryAmount, { color: colors.danger }]}>
                {formatCurrency(borrowData?.summary?.totalBorrowed)}
              </Text>
            </View>
            <View style={[styles.borrowDivider, { backgroundColor: colors.border }]} />
            <View style={styles.borrowBox}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Owed to me</Text>
              <Text style={[styles.summaryAmount, { color: colors.success }]}>
                {formatCurrency(borrowData?.summary?.totalLent)}
              </Text>
            </View>
          </View>

          {activeRecords.length === 0 ? (
            <Text style={{ color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.md }}>
              No active borrow/lend records
            </Text>
          ) : (
            activeRecords.map((r) => (
              <View key={r._id} style={[styles.borrowRow, { borderBottomColor: colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.borrowName, { color: colors.text }]}>{r.personName}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {r.type === 'borrowed' ? 'I borrowed' : 'I lent'}
                  </Text>
                </View>
                <Text
                  style={{
                    fontWeight: '700',
                    color: r.type === 'borrowed' ? colors.danger : colors.success,
                  }}
                >
                  {formatCurrency(r.amount)}
                </Text>
                <TouchableOpacity onPress={() => handleSettle(r._id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="checkmark-circle-outline" size={22} color={colors.primary} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: spacing.xl },
  scroll: { padding: spacing.md, paddingBottom: spacing.xl },
  typeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  typeBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center', borderWidth: 1.5 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: spacing.sm },
  input: { borderRadius: radius.md, padding: spacing.md, borderWidth: 1, fontSize: 16, marginBottom: spacing.md },
  amountInput: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  listCard: { marginTop: spacing.sm },
  borrowSummary: { flexDirection: 'row', marginBottom: spacing.md },
  borrowBox: { flex: 1, alignItems: 'center' },
  borrowDivider: { width: 1 },
  summaryAmount: { fontSize: 18, fontWeight: '800', marginTop: 4 },
  borrowRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, gap: spacing.sm },
  borrowName: { fontSize: 15, fontWeight: '600' },
});
