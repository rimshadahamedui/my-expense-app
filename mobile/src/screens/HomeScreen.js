import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import GradientCard, { Card } from '../components/Card';
import ProgressBar from '../components/ProgressBar';
import ActionSheet from '../components/ActionSheet';
import DateField from '../components/DateField';
import { CategoryIcon } from '../components/CategoryChip';
import { api } from '../api/client';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';
import { formatCurrency, getMonthName, getCurrentYearMonth } from '../utils/format';
import { alertError } from '../utils/confirm';

export default function HomeScreen({ navigation }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [vaultSheet, setVaultSheet] = useState(null);
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [depositModal, setDepositModal] = useState(false);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDate, setTransferDate] = useState(new Date());
  const [transferring, setTransferring] = useState(false);
  const [goalInput, setGoalInput] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);
  const { year, month } = getCurrentYearMonth();

  const loadData = async () => {
    try {
      const summaryData = await api.getMonthlySummary(year, month);
      setSummary(summaryData);
      setGoalInput(summaryData.savingsGoal ? String(summaryData.savingsGoal) : '');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [year, month])
  );

  const vault = summary?.vaultBalances || { cash: 0, bank: 0 };
  const allowance = summary?.dailySpendAllowance ?? 0;
  const isOverBudget = allowance < 0;
  const spendProgress = summary?.income > 0 ? summary.totalSpent / summary.income : 0;

  const handleWithdraw = async () => {
    const amount = parseFloat(transferAmount);
    if (!amount || amount <= 0) {
      alertError('Invalid amount', 'Enter a valid amount.');
      return;
    }
    setTransferring(true);
    try {
      await api.createWithdrawal({ amount, date: transferDate.toISOString() });
      setWithdrawModal(false);
      setTransferAmount('');
      setTransferDate(new Date());
      loadData();
    } catch (err) {
      alertError('Error', err.message);
    } finally {
      setTransferring(false);
    }
  };

  const handleDeposit = async () => {
    const amount = parseFloat(transferAmount);
    if (!amount || amount <= 0) {
      alertError('Invalid amount', 'Enter a valid amount.');
      return;
    }
    setTransferring(true);
    try {
      await api.createDeposit({ amount, date: transferDate.toISOString() });
      setDepositModal(false);
      setTransferAmount('');
      setTransferDate(new Date());
      loadData();
    } catch (err) {
      alertError('Error', err.message);
    } finally {
      setTransferring(false);
    }
  };

  const handleSaveGoal = async () => {
    const goal = parseFloat(goalInput) || 0;
    setSavingGoal(true);
    try {
      await api.updateBudget({ year, month, savingsGoal: goal });
      await loadData();
    } catch (err) {
      alertError('Error', err.message);
    } finally {
      setSavingGoal(false);
    }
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
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadData(); }}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>Dashboard</Text>
            <Text style={[styles.monthTitle, { color: colors.text }]}>
              {getMonthName(month)} {year}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.surface }]}
              onPress={() => navigation.navigate('Calculator', { summary })}
            >
              <Ionicons name="calculator-outline" size={20} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.surface }]}
              onPress={toggleTheme}
            >
              <Ionicons name={isDark ? 'sunny' : 'moon'} size={20} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.surface }]}
              onPress={() => navigation.navigate('Budget')}
            >
              <Ionicons name="wallet-outline" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.vaultRow}>
          <Pressable
            onLongPress={() => setVaultSheet('cash')}
            delayLongPress={400}
            style={({ pressed }) => [{ flex: 1, opacity: pressed ? 0.85 : 1 }]}
          >
            <LinearGradient colors={['#059669', '#10B981']} style={styles.vaultCard}>
              <View style={styles.vaultCardTop}>
                <Ionicons name="cash" size={20} color="#fff" />
                <Text style={styles.vaultCardLabel}>Cash Vault</Text>
              </View>
              <Text style={styles.vaultCardAmount}>{formatCurrency(vault.cash)}</Text>
            </LinearGradient>
          </Pressable>
          <Pressable
            onLongPress={() => setVaultSheet('bank')}
            delayLongPress={400}
            style={({ pressed }) => [{ flex: 1, opacity: pressed ? 0.85 : 1 }]}
          >
            <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.vaultCard}>
              <View style={styles.vaultCardTop}>
                <Ionicons name="card" size={20} color="#fff" />
                <Text style={styles.vaultCardLabel}>Bank Vault</Text>
              </View>
              <Text style={styles.vaultCardAmount}>{formatCurrency(vault.bank)}</Text>
            </LinearGradient>
          </Pressable>
        </View>

        <Card style={styles.goalCard}>
          <Text style={[styles.goalLabel, { color: colors.textSecondary }]}>Monthly savings goal</Text>
          <View style={styles.goalRow}>
            <TextInput
              style={[styles.goalInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder="Rs. 0"
              placeholderTextColor={colors.textMuted}
              value={goalInput}
              onChangeText={setGoalInput}
              keyboardType="decimal-pad"
            />
            <TouchableOpacity
              style={[styles.goalBtn, { backgroundColor: colors.primary }, savingGoal && { opacity: 0.7 }]}
              onPress={handleSaveGoal}
              disabled={savingGoal}
            >
              {savingGoal ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.goalBtnText}>Set</Text>
              )}
            </TouchableOpacity>
          </View>
        </Card>

        <Card
          style={[
            styles.allowanceCard,
            {
              backgroundColor: isOverBudget ? colors.dangerLight : colors.successLight,
              borderColor: isOverBudget ? colors.danger + '50' : colors.success + '50',
              borderWidth: 1,
            },
          ]}
        >
          <View style={styles.allowanceHeader}>
            <Ionicons
              name={isOverBudget ? 'warning' : 'trending-down'}
              size={22}
              color={isOverBudget ? colors.danger : colors.success}
            />
            <Text style={[styles.allowanceTitle, { color: colors.text }]}>
              {isOverBudget ? 'Over budget' : 'Eligible spending per day'}
            </Text>
          </View>
          <Text
            style={[
              styles.allowanceAmount,
              { color: isOverBudget ? colors.danger : colors.success },
            ]}
          >
            {formatCurrency(Math.abs(allowance))}
            <Text style={styles.allowanceUnit}>/day</Text>
          </Text>
          <Text style={[styles.allowanceSub, { color: colors.textSecondary }]}>
            {summary?.daysRemaining ?? 0} days left
          </Text>
        </Card>

        <GradientCard style={styles.heroCard}>
          <Text style={styles.heroLabel}>Total spent this month</Text>
          <Text style={styles.heroAmount}>{formatCurrency(summary?.totalSpent)}</Text>
          {summary?.income > 0 && (
            <>
              <View style={styles.heroStats}>
                <View style={styles.heroStat}>
                  <Text style={styles.heroStatLabel}>Income</Text>
                  <Text style={styles.heroStatValue}>{formatCurrency(summary.income)}</Text>
                </View>
                <View style={styles.heroDivider} />
                <View style={styles.heroStat}>
                  <Text style={styles.heroStatLabel}>Remaining</Text>
                  <Text style={styles.heroStatValue}>
                    {formatCurrency(summary.amountLeftToSpend ?? summary.income - summary.totalSpent)}
                  </Text>
                </View>
              </View>
              <ProgressBar
                progress={spendProgress}
                color={spendProgress > 0.9 ? colors.danger : '#fff'}
                height={6}
              />
            </>
          )}
        </GradientCard>

        {summary?.income === 0 && (
          <TouchableOpacity onPress={() => navigation.navigate('Budget')}>
            <Card style={[styles.setupCard, { borderColor: colors.primary + '50', borderWidth: 1, borderStyle: 'dashed' }]}>
              <Ionicons name="add-circle-outline" size={28} color={colors.primary} />
              <View style={styles.setupText}>
                <Text style={[styles.setupTitle, { color: colors.text }]}>Record your income</Text>
                <Text style={[styles.setupSub, { color: colors.textSecondary }]}>
                  Add income to unlock daily spending targets
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Card>
          </TouchableOpacity>
        )}

        {summary?.categoryBreakdown?.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>By category</Text>
            <Card>
              {summary.categoryBreakdown.map((item, index) => (
                <TouchableOpacity
                  key={item.category._id}
                  onPress={() => {
                    navigation.getParent()?.navigate('Timeline', {
                      screen: 'TimelineMain',
                      params: {
                        year,
                        month,
                        categoryId: item.category._id,
                        categoryName: item.category.name,
                      },
                    });
                  }}
                  activeOpacity={0.7}
                  style={[
                    styles.categoryRow,
                    index < summary.categoryBreakdown.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <CategoryIcon category={item.category} size={36} />
                  <Text style={[styles.categoryName, { color: colors.text }]}>{item.category.name}</Text>
                  <Text style={[styles.categoryAmount, { color: colors.text }]}>
                    {formatCurrency(item.total)}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
            </Card>
          </View>
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => navigation.navigate('AddExpense')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <ActionSheet
        visible={vaultSheet === 'bank'}
        onClose={() => setVaultSheet(null)}
        title="Bank Vault"
        message={formatCurrency(vault.bank)}
        actions={[
          {
            label: 'Withdraw to Cash',
            icon: 'swap-horizontal',
            onPress: () => setWithdrawModal(true),
          },
        ]}
      />

      <ActionSheet
        visible={vaultSheet === 'cash'}
        onClose={() => setVaultSheet(null)}
        title="Cash Vault"
        message={formatCurrency(vault.cash)}
        actions={[
          {
            label: 'Deposit to Bank',
            icon: 'swap-horizontal',
            onPress: () => setDepositModal(true),
          },
        ]}
      />

      <Modal visible={withdrawModal} animationType="fade" transparent>
        <KeyboardAvoidingView
          style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Bank → Cash</Text>
            <Text style={{ color: colors.textMuted, marginBottom: spacing.md }}>
              Bank balance: {formatCurrency(vault.bank)}
            </Text>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Amount</Text>
            <TextInput
              style={[styles.amountInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder="Rs. 0"
              placeholderTextColor={colors.textMuted}
              value={transferAmount}
              onChangeText={setTransferAmount}
              keyboardType="decimal-pad"
            />
            <DateField date={transferDate} onChange={setTransferDate} label="Date" />
            <View style={[styles.modalActions, { marginTop: spacing.md }]}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: colors.background }]}
                onPress={() => { setWithdrawModal(false); setTransferAmount(''); }}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: colors.primary }, transferring && { opacity: 0.7 }]}
                onPress={handleWithdraw}
                disabled={transferring}
              >
                {transferring ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.confirmBtnText}>Withdraw</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={depositModal} animationType="fade" transparent>
        <KeyboardAvoidingView
          style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Cash → Bank</Text>
            <Text style={{ color: colors.textMuted, marginBottom: spacing.md }}>
              Cash balance: {formatCurrency(vault.cash)}
            </Text>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Amount</Text>
            <TextInput
              style={[styles.amountInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder="Rs. 0"
              placeholderTextColor={colors.textMuted}
              value={transferAmount}
              onChangeText={setTransferAmount}
              keyboardType="decimal-pad"
            />
            <DateField date={transferDate} onChange={setTransferDate} label="Date" />
            <View style={[styles.modalActions, { marginTop: spacing.md }]}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: colors.background }]}
                onPress={() => { setDepositModal(false); setTransferAmount(''); }}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: colors.income }, transferring && { opacity: 0.7 }]}
                onPress={handleDeposit}
                disabled={transferring}
              >
                {transferring ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.confirmBtnText}>Deposit</Text>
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
  scroll: { padding: spacing.md, paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  greeting: { fontSize: 14 },
  monthTitle: { fontSize: 26, fontWeight: '800', marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: spacing.sm },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vaultRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  vaultCard: { flex: 1, borderRadius: radius.lg, padding: spacing.md },
  vaultCardTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  vaultCardLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600' },
  vaultCardAmount: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: spacing.sm },
  goalCard: { marginBottom: spacing.md },
  goalLabel: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  goalRow: { flexDirection: 'row', gap: spacing.sm },
  goalInput: {
    flex: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  goalBtn: { paddingHorizontal: spacing.lg, borderRadius: radius.md, justifyContent: 'center' },
  goalBtnText: { color: '#fff', fontWeight: '700' },
  allowanceCard: { marginBottom: spacing.md },
  allowanceHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  allowanceTitle: { fontSize: 15, fontWeight: '600' },
  allowanceAmount: { fontSize: 32, fontWeight: '800', marginTop: spacing.sm },
  allowanceUnit: { fontSize: 16, fontWeight: '500' },
  allowanceSub: { fontSize: 13, marginTop: 4 },
  heroCard: { marginBottom: spacing.md },
  heroLabel: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  heroAmount: { fontSize: 34, fontWeight: '800', color: '#fff' },
  heroStats: { flexDirection: 'row', marginTop: spacing.md, marginBottom: spacing.sm },
  heroStat: { flex: 1 },
  heroStatLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)' },
  heroStatValue: { fontSize: 15, fontWeight: '700', color: '#fff', marginTop: 2 },
  heroDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: spacing.md },
  setupCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  setupText: { flex: 1 },
  setupTitle: { fontSize: 15, fontWeight: '600' },
  setupSub: { fontSize: 13, marginTop: 2 },
  section: { marginTop: spacing.md },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: spacing.sm },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  categoryName: { flex: 1, fontSize: 15, fontWeight: '500' },
  categoryAmount: { fontSize: 15, fontWeight: '700' },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modal: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: spacing.sm },
  fieldLabel: { fontSize: 14, fontWeight: '600', marginBottom: spacing.sm },
  amountInput: {
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  modalActions: { flexDirection: 'row', gap: spacing.sm },
  cancelBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  confirmBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  confirmBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});

