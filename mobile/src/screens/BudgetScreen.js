import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import GradientCard, { Card } from '../components/Card';
import ActionSheet from '../components/ActionSheet';
import ScreenHeader from '../components/ScreenHeader';
import DateField from '../components/DateField';
import { api } from '../api/client';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';
import { formatCurrency, formatDate, getMonthName, getCurrentYearMonth } from '../utils/format';
import { confirmAction, alertError } from '../utils/confirm';

export default function BudgetScreen({ navigation }) {
  const { colors } = useTheme();
  const { year, month } = getCurrentYearMonth();
  const [summary, setSummary] = useState(null);
  const [incomes, setIncomes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [incomeModal, setIncomeModal] = useState(false);
  const [selectedIncome, setSelectedIncome] = useState(null);
  const [incomeTitle, setIncomeTitle] = useState('');
  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeVault, setIncomeVault] = useState('bank');
  const [incomeDate, setIncomeDate] = useState(new Date());
  const [addingIncome, setAddingIncome] = useState(false);

  const loadData = async () => {
    try {
      const [summaryData, incomeData] = await Promise.all([
        api.getMonthlySummary(year, month),
        api.getIncomes(year, month),
      ]);
      setSummary(summaryData);
      setIncomes(incomeData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { loadData(); }, [year, month]));

  const totalIncome = summary?.income ?? 0;

  const handleAddIncome = async () => {
    if (!incomeTitle.trim()) {
      alertError('Title required', 'Enter a title.');
      return;
    }
    const amount = parseFloat(incomeAmount);
    if (!amount || amount <= 0) {
      alertError('Invalid amount', 'Enter a valid amount.');
      return;
    }
    setAddingIncome(true);
    try {
      await api.createIncome({
        title: incomeTitle.trim(),
        amount,
        vault: incomeVault,
        date: incomeDate.toISOString(),
      });
      setIncomeModal(false);
      setIncomeTitle('');
      setIncomeAmount('');
      setIncomeDate(new Date());
      await loadData();
    } catch (err) {
      alertError('Error', err.message);
    } finally {
      setAddingIncome(false);
    }
  };

  const handleDeleteIncome = (id) => {
    confirmAction('Delete income', 'Remove this income entry?', async () => {
      try {
        await api.deleteIncome(id);
        loadData();
      } catch (err) {
        alertError('Error', err.message);
      }
    });
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScreenHeader
        navigation={navigation}
        title="Income"
        subtitle={`${getMonthName(month)} ${year}`}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <GradientCard style={styles.incomeHero}>
          <Text style={styles.incomeHeroLabel}>Total this month</Text>
          <Text style={styles.incomeHeroAmount}>{formatCurrency(totalIncome)}</Text>
        </GradientCard>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Entries</Text>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => setIncomeModal(true)}
          >
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        <Card>
          {incomes.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="cash-outline" size={36} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.text }]}>No income recorded</Text>
            </View>
          ) : (
            incomes.map((inc, index) => (
              <Pressable
                key={inc._id}
                onLongPress={() => setSelectedIncome(inc)}
                delayLongPress={400}
                style={({ pressed }) => [
                  styles.item,
                  index < incomes.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                  { opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <View style={[styles.itemIcon, { backgroundColor: colors.incomeLight }]}>
                  <Ionicons name="arrow-down-circle" size={22} color={colors.income} />
                </View>
                <View style={styles.itemInfo}>
                  <Text style={[styles.itemTitle, { color: colors.text }]}>{inc.title}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {formatDate(inc.date)} · {inc.vault === 'bank' ? 'Bank' : 'Cash'}
                  </Text>
                </View>
                <Text style={[styles.itemAmount, { color: colors.income }]}>
                  +{formatCurrency(inc.amount)}
                </Text>
              </Pressable>
            ))
          )}
        </Card>
      </ScrollView>

      <ActionSheet
        visible={!!selectedIncome}
        onClose={() => setSelectedIncome(null)}
        title={selectedIncome?.title}
        message={selectedIncome ? formatCurrency(selectedIncome.amount) : undefined}
        actions={[
          {
            label: 'Delete',
            icon: 'trash-outline',
            destructive: true,
            onPress: () => {
              const id = selectedIncome._id;
              setSelectedIncome(null);
              handleDeleteIncome(id);
            },
          },
        ]}
      />

      <Modal visible={incomeModal} animationType="fade" transparent>
        <KeyboardAvoidingView
          style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add Income</Text>
            <DateField date={incomeDate} onChange={setIncomeDate} label="Date" />
            <Text style={[styles.label, { color: colors.textSecondary }]}>Source</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder="Title"
              placeholderTextColor={colors.textMuted}
              value={incomeTitle}
              onChangeText={setIncomeTitle}
              autoFocus
            />
            <Text style={[styles.label, { color: colors.textSecondary }]}>Amount (Rs.)</Text>
            <TextInput
              style={[styles.input, styles.amountInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              value={incomeAmount}
              onChangeText={setIncomeAmount}
              keyboardType="decimal-pad"
            />
            <Text style={[styles.label, { color: colors.textSecondary }]}>Deposit to vault</Text>
            <View style={styles.vaultRow}>
              {['bank', 'cash'].map((v) => (
                <TouchableOpacity
                  key={v}
                  onPress={() => setIncomeVault(v)}
                  style={[
                    styles.vaultBtn,
                    {
                      backgroundColor: incomeVault === v ? colors.primary + '20' : colors.background,
                      borderColor: incomeVault === v ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Ionicons name={v === 'bank' ? 'card' : 'cash'} size={18} color={incomeVault === v ? colors.primary : colors.textMuted} />
                  <Text style={{ color: incomeVault === v ? colors.primary : colors.text, fontWeight: '600' }}>
                    {v === 'bank' ? 'Bank' : 'Cash'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: colors.background }]}
                onPress={() => setIncomeModal(false)}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.income }, addingIncome && { opacity: 0.7 }]}
                onPress={handleAddIncome}
                disabled={addingIncome}
              >
                {addingIncome ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>Add Income</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: spacing.md, paddingBottom: spacing.xl },
  incomeHero: { marginBottom: spacing.md },
  incomeHeroLabel: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  incomeHeroAmount: { fontSize: 36, fontWeight: '800', color: '#fff', marginTop: 4 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  empty: { alignItems: 'center', paddingVertical: spacing.lg },
  emptyText: { fontSize: 15, fontWeight: '600', marginTop: spacing.sm },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, gap: spacing.sm },
  itemIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  itemInfo: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '600' },
  itemAmount: { fontSize: 15, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '600', marginBottom: spacing.sm, marginTop: spacing.sm },
  input: {
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    borderWidth: 1,
  },
  amountInput: { fontSize: 28, fontWeight: '700', textAlign: 'center' },
  vaultRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  vaultBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modal: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: spacing.md },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  cancelBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  saveBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
