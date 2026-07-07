import { useCallback, useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ActionSheet from '../components/ActionSheet';
import MonthPicker from '../components/MonthPicker';
import YearDropdown from '../components/YearDropdown';
import { api } from '../api/client';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';
import { ICON_MAP } from '../theme/categoryOptions';
import { formatCurrency, getCurrentYearMonth } from '../utils/format';
import { buildAllEntries, filterEntriesByMonth, filterEntriesByCategory, filterEntriesByPayment } from '../utils/timeline';
import { confirmAction } from '../utils/confirm';

const ROW_GAP = 8;

function RowLeadingIcon({ entry, colors }) {
  const isIncome = entry.type === 'income';
  const isSaving = entry.type === 'saving';
  const item = entry.data;

  if (isIncome) {
    return <Ionicons name="arrow-down-circle" size={18} color={colors.income} />;
  }
  if (isSaving) {
    return <Ionicons name="wallet" size={18} color={colors.primary} />;
  }

  const category = item.category;
  const iconName = ICON_MAP[category?.icon] || 'pricetag';
  const color = category?.color || colors.textMuted;
  return <Ionicons name={iconName} size={18} color={color} />;
}

function PaymentIcon({ entry, colors }) {
  const item = entry.data;

  if (entry.type === 'expense') {
    return (
      <Ionicons
        name={item.paymentMethod === 'card' ? 'card-outline' : 'cash-outline'}
        size={18}
        color={colors.textMuted}
      />
    );
  }
  if (entry.type === 'income') {
    return (
      <Ionicons
        name={item.vault === 'cash' ? 'cash-outline' : 'business-outline'}
        size={18}
        color={colors.textMuted}
      />
    );
  }
  return (
    <Ionicons
      name={item.sourceVault === 'cash' ? 'cash-outline' : 'business-outline'}
      size={18}
      color={colors.textMuted}
    />
  );
}

function TimelineRow({ entry, isFirst, isLast, onLongPress }) {
  const { colors } = useTheme();
  const isIncome = entry.type === 'income';
  const isSaving = entry.type === 'saving';
  const item = entry.data;
  const day = new Date(item.date).getDate();

  const accentColor = isIncome ? colors.income : isSaving ? colors.primary : colors.danger;
  const amountColor = isIncome ? colors.income : isSaving ? colors.primary : colors.text;
  const amountPrefix = isIncome ? '+' : isSaving ? '→' : '−';

  return (
    <Pressable
      onLongPress={onLongPress}
      delayLongPress={400}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={styles.timelineRail}>
        {!isFirst ? (
          <View style={[styles.railLine, styles.railLineTop, { backgroundColor: colors.border }]} />
        ) : (
          <View style={styles.railSpacer} />
        )}
        <View
          style={[
            styles.dayDot,
            { borderColor: accentColor, backgroundColor: colors.background },
          ]}
        >
          <Text style={[styles.dayText, { color: accentColor }]}>{day}</Text>
        </View>
        {!isLast ? (
          <View style={[styles.railLine, styles.railLineBottom, { backgroundColor: colors.border }]} />
        ) : (
          <View style={styles.railSpacer} />
        )}
      </View>

      <View style={[styles.rowCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <RowLeadingIcon entry={entry} colors={colors} />
        <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
          {item.title}
        </Text>
        <View style={styles.amountGroup}>
          <Text style={[styles.rowAmount, { color: amountColor }]}>
            {amountPrefix}{formatCurrency(item.amount)}
          </Text>
          <PaymentIcon entry={entry} colors={colors} />
        </View>
      </View>
    </Pressable>
  );
}

export default function TimelineScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { year: currentYear, month: currentMonth } = getCurrentYearMonth();
  const [allEntries, setAllEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [categoryName, setCategoryName] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');

  useEffect(() => {
    if (route.params?.categoryId) {
      setSelectedYear(route.params.year ?? currentYear);
      setSelectedMonth(route.params.month ?? currentMonth);
      setCategoryFilter(route.params.categoryId);
      setCategoryName(route.params.categoryName ?? '');
    }
  }, [route.params?.categoryId, route.params?.year, route.params?.month, route.params?.categoryName, currentYear, currentMonth]);

  const loadData = async () => {
    try {
      const [expenses, incomes, savings] = await Promise.all([
        api.getExpenses(),
        api.getIncomes(),
        api.getAllSavings(),
      ]);
      setAllEntries(buildAllEntries(expenses, incomes, savings));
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
    }, [])
  );

  const monthEntries = useMemo(() => {
    const byMonth = filterEntriesByMonth(allEntries, selectedYear, selectedMonth);
    const byCategory = filterEntriesByCategory(byMonth, categoryFilter);
    return filterEntriesByPayment(byCategory, paymentFilter);
  }, [allEntries, selectedYear, selectedMonth, categoryFilter, paymentFilter]);

  const clearCategoryFilter = () => {
    setCategoryFilter(null);
    setCategoryName('');
    navigation.setParams({ categoryId: undefined, categoryName: undefined });
  };

  const handleDeleteExpense = (id) => {
    confirmAction('Delete expense', 'Remove this expense?', async () => {
      try {
        await api.deleteExpense(id);
        loadData();
      } catch (err) {
        console.error(err);
      }
    });
  };

  const handleDeleteIncome = (id) => {
    confirmAction('Delete income', 'Remove this income entry?', async () => {
      try {
        await api.deleteIncome(id);
        loadData();
      } catch (err) {
        console.error(err);
      }
    });
  };

  const handleDeleteSaving = (id) => {
    confirmAction('Delete saving', 'Remove this savings entry?', async () => {
      try {
        await api.deleteSaving(id);
        loadData();
      } catch (err) {
        console.error(err);
      }
    });
  };

  const sheetActions =
    selectedEntry?.type === 'expense'
      ? [
          {
            label: 'Edit',
            icon: 'create-outline',
            onPress: () =>
              navigation.navigate('AddExpense', { expense: selectedEntry.data }),
          },
          {
            label: 'Delete',
            icon: 'trash-outline',
            destructive: true,
            onPress: () => handleDeleteExpense(selectedEntry.data._id),
          },
        ]
      : selectedEntry?.type === 'income'
        ? [
            {
              label: 'Delete',
              icon: 'trash-outline',
              destructive: true,
              onPress: () => handleDeleteIncome(selectedEntry.data._id),
            },
          ]
        : selectedEntry?.type === 'saving'
          ? [
              {
                label: 'Delete',
                icon: 'trash-outline',
                destructive: true,
                onPress: () => handleDeleteSaving(selectedEntry.data._id),
              },
            ]
          : [];

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <FlatList
        data={monthEntries}
        keyExtractor={(item) => `${item.type}-${item.id}`}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.pageHeader}>
              <Text style={[styles.pageTitle, { color: colors.text }]}>Timeline</Text>
              <YearDropdown year={selectedYear} onChange={setSelectedYear} />
            </View>
            <MonthPicker month={selectedMonth} onMonthChange={setSelectedMonth} />
            <View style={styles.paymentFilterRow}>
              {[
                { key: 'all', label: 'All', icon: 'list' },
                { key: 'cash', label: 'Cash', icon: 'cash-outline' },
                { key: 'card', label: 'Card', icon: 'card-outline' },
              ].map((opt) => {
                const selected = paymentFilter === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setPaymentFilter(opt.key)}
                    style={[
                      styles.paymentChip,
                      {
                        backgroundColor: selected ? colors.primary : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={15}
                      color={selected ? '#fff' : colors.textSecondary}
                    />
                    <Text
                      style={{
                        color: selected ? '#fff' : colors.textSecondary,
                        fontWeight: '600',
                        fontSize: 13,
                      }}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {categoryFilter ? (
              <TouchableOpacity
                onPress={clearCategoryFilter}
                style={[styles.filterChip, { backgroundColor: colors.primaryLight, borderColor: colors.primary + '40' }]}
              >
                <Ionicons name="funnel" size={14} color={colors.primary} />
                <Text style={[styles.filterText, { color: colors.primary }]}>{categoryName}</Text>
                <Ionicons name="close-circle" size={16} color={colors.primary} />
              </TouchableOpacity>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="time-outline" size={48} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No activity</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              {categoryFilter
                ? `No expenses in ${categoryName} for this month`
                : paymentFilter !== 'all'
                  ? `No ${paymentFilter} records for this month`
                  : 'Nothing recorded for this month'}
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <TimelineRow
            entry={item}
            isFirst={index === 0}
            isLast={index === monthEntries.length - 1}
            onLongPress={() => setSelectedEntry(item)}
          />
        )}
      />

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => navigation.navigate('AddExpense')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      <ActionSheet
        visible={!!selectedEntry}
        onClose={() => setSelectedEntry(null)}
        title={selectedEntry?.data?.title}
        message={
          selectedEntry ? formatCurrency(selectedEntry.data.amount) : undefined
        }
        actions={sheetActions}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  pageTitle: { fontSize: 26, fontWeight: '800' },
  list: { padding: spacing.md, paddingBottom: 100 },
  paymentFilterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  paymentChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  filterText: { fontSize: 13, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    marginBottom: ROW_GAP,
    alignItems: 'stretch',
  },
  timelineRail: {
    width: 40,
    alignItems: 'center',
    marginRight: spacing.sm,
    alignSelf: 'stretch',
  },
  railLine: {
    width: 2,
    flex: 1,
    minHeight: 2,
  },
  railLineTop: {
    marginTop: -ROW_GAP / 2,
  },
  railLineBottom: {
    marginBottom: -ROW_GAP / 2,
  },
  railSpacer: {
    flex: 1,
  },
  dayDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  dayText: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 15,
  },
  rowCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: spacing.sm + 2,
  },
  rowTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  amountGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
    marginLeft: 'auto',
  },
  rowAmount: {
    fontSize: 17,
    fontWeight: '700',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
    paddingHorizontal: spacing.lg,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginTop: spacing.md },
  emptySub: { fontSize: 14, textAlign: 'center', marginTop: spacing.sm },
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
});
