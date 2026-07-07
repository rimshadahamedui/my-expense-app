import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '../components/Card';
import { CategoryIcon } from '../components/CategoryChip';
import MonthPicker from '../components/MonthPicker';
import YearDropdown from '../components/YearDropdown';
import { api } from '../api/client';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';
import { formatCurrency, getMonthName, getCurrentYearMonth } from '../utils/format';

export default function StatisticsScreen() {
  const { colors } = useTheme();
  const { year: currentYear, month: currentMonth } = getCurrentYearMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [categoryStats, setCategoryStats] = useState(null);
  const [vaultBalances, setVaultBalances] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const [monthCats, vaults] = await Promise.all([
        api.getCategoryStats(selectedYear, selectedMonth),
        api.getVaultBalances(),
      ]);
      setCategoryStats(monthCats);
      setVaultBalances(vaults);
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
    }, [selectedYear, selectedMonth])
  );

  const activeList = categoryStats?.activeCategories || [];
  const maxCategoryTotal = Math.max(...activeList.map((c) => c.total), 1);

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
        <View style={styles.pageHeader}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Statistics</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Spending by category
            </Text>
          </View>
          <YearDropdown year={selectedYear} onChange={setSelectedYear} />
        </View>

        <MonthPicker month={selectedMonth} onMonthChange={setSelectedMonth} />

        <View style={styles.vaultRow}>
          <LinearGradient colors={['#059669', '#10B981']} style={styles.vaultCard}>
            <Ionicons name="cash" size={22} color="#fff" />
            <Text style={styles.vaultLabel}>Cash vault</Text>
            <Text style={styles.vaultAmount}>{formatCurrency(vaultBalances?.cash)}</Text>
          </LinearGradient>
          <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.vaultCard}>
            <Ionicons name="card" size={22} color="#fff" />
            <Text style={styles.vaultLabel}>Bank vault</Text>
            <Text style={styles.vaultAmount}>{formatCurrency(vaultBalances?.bank)}</Text>
          </LinearGradient>
        </View>

        <LinearGradient
          colors={[colors.gradientStart, colors.gradientEnd]}
          style={styles.heroCard}
        >
          <Text style={styles.heroLabel}>
            {getMonthName(selectedMonth)} {selectedYear}
          </Text>
          <Text style={styles.heroAmount}>{formatCurrency(categoryStats?.totalSpent)}</Text>
          <Text style={styles.heroSub}>
            {activeList.length} categories · {categoryStats?.expenseCount || 0} expenses
          </Text>
        </LinearGradient>

        <Card style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Category breakdown
          </Text>

          {activeList.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="pie-chart-outline" size={36} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.text }]}>
                No expenses in this period
              </Text>
            </View>
          ) : (
            activeList.map((item) => (
              <View key={item.category._id} style={styles.catBlock}>
                <View style={styles.catHeader}>
                  <CategoryIcon category={item.category} size={40} />
                  <View style={styles.catInfo}>
                    <Text style={[styles.catName, { color: colors.text }]}>
                      {item.category.name}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      {item.count} transaction{item.count !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <View style={styles.catRight}>
                    <Text style={[styles.catAmount, { color: colors.text }]}>
                      {formatCurrency(item.total)}
                    </Text>
                    <Text style={[styles.catPct, { color: item.category.color }]}>
                      {item.percentage}%
                    </Text>
                  </View>
                </View>
                <View style={[styles.catBarTrack, { backgroundColor: colors.border }]}>
                  <View
                    style={[
                      styles.catBarFill,
                      {
                        width: `${(item.total / maxCategoryTotal) * 100}%`,
                        backgroundColor: item.category.color,
                      },
                    ]}
                  />
                </View>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: spacing.md, paddingBottom: spacing.xl },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 14, marginTop: 2 },
  vaultRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  vaultCard: { flex: 1, borderRadius: radius.lg, padding: spacing.md },
  vaultLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: spacing.sm },
  vaultAmount: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 2 },
  heroCard: { borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  heroAmount: { color: '#fff', fontSize: 34, fontWeight: '800', marginTop: 4 },
  heroSub: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 4 },
  section: { marginBottom: spacing.md },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginBottom: spacing.md },
  empty: { alignItems: 'center', paddingVertical: spacing.lg },
  emptyText: { fontSize: 15, fontWeight: '600', marginTop: spacing.sm },
  catBlock: { marginBottom: spacing.md },
  catHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  catInfo: { flex: 1 },
  catName: { fontSize: 15, fontWeight: '600' },
  catRight: { alignItems: 'flex-end' },
  catAmount: { fontSize: 15, fontWeight: '700' },
  catPct: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  catBarTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  catBarFill: { height: '100%', borderRadius: 4 },
});
