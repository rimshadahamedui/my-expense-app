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
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '../components/Card';
import ActionSheet from '../components/ActionSheet';
import DateField from '../components/DateField';
import { api } from '../api/client';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';
import { formatCurrency, formatDate, getMonthName, getCurrentYearMonth } from '../utils/format';
import { confirmAction, alertError } from '../utils/confirm';

export default function SavingsScreen() {
  const { colors } = useTheme();
  const { year, month } = getCurrentYearMonth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [sourceVault, setSourceVault] = useState('bank');
  const [note, setNote] = useState('');
  const [savingDate, setSavingDate] = useState(new Date());
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      const result = await api.getSavings(year, month);
      setData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadData(); }, [year, month]));

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setNote('');
    setSourceVault('bank');
    setSavingDate(new Date());
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setSelectedItem(null);
    setEditingId(item._id);
    setTitle(item.title);
    setAmount(String(item.amount));
    setNote(item.note || '');
    setSourceVault(item.sourceVault === 'cash' ? 'cash' : 'bank');
    setSavingDate(new Date(item.date));
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      alertError('Title required', 'Enter a title.');
      return;
    }
    const parsed = parseFloat(amount);
    if (!parsed || parsed <= 0) {
      alertError('Invalid amount', 'Enter a valid amount.');
      return;
    }
    setSaving(true);
    try {
      const body = {
        title: title.trim(),
        amount: parsed,
        sourceVault,
        note: note.trim(),
        date: savingDate.toISOString(),
      };
      if (editingId) {
        await api.updateSaving(editingId, body);
      } else {
        await api.createSaving(body);
      }
      setModalVisible(false);
      loadData();
    } catch (err) {
      alertError('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id) => {
    confirmAction('Delete saving', 'Remove this savings entry?', async () => {
      try {
        await api.deleteSaving(id);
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

  const saved = data?.totalSaved || 0;
  const vault = data?.vaultBalances || {};

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} tintColor={colors.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>Savings</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {getMonthName(month)} {year}
        </Text>

        <LinearGradient colors={['#059669', '#10B981']} style={styles.heroCard}>
          <Text style={styles.heroLabel}>Saved this month</Text>
          <Text style={styles.heroAmount}>{formatCurrency(saved)}</Text>
          <Text style={styles.heroSub}>Savings vault · {formatCurrency(vault.savings)}</Text>
        </LinearGradient>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Entries</Text>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.success }]}
            onPress={openCreate}
          >
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        <Card>
          {data?.savings?.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="wallet-outline" size={40} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.text }]}>No savings yet</Text>
            </View>
          ) : (
            data.savings.map((item, index) => (
              <Pressable
                key={item._id}
                onLongPress={() => setSelectedItem(item)}
                delayLongPress={400}
                style={({ pressed }) => [
                  styles.item,
                  index < data.savings.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                  { opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <View style={[styles.itemIcon, { backgroundColor: colors.successLight }]}>
                  <Ionicons name="trending-up" size={20} color={colors.success} />
                </View>
                <View style={styles.itemInfo}>
                  <Text style={[styles.itemTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {formatDate(item.date)} · {item.sourceVault === 'bank' ? 'Bank' : 'Cash'}
                  </Text>
                </View>
                <Text style={[styles.itemAmount, { color: colors.success }]}>
                  +{formatCurrency(item.amount)}
                </Text>
              </Pressable>
            ))
          )}
        </Card>
      </ScrollView>

      <ActionSheet
        visible={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.title}
        message={selectedItem ? formatCurrency(selectedItem.amount) : undefined}
        actions={[
          {
            label: 'Edit',
            icon: 'create-outline',
            onPress: () => openEdit(selectedItem),
          },
          {
            label: 'Delete',
            icon: 'trash-outline',
            destructive: true,
            onPress: () => handleDelete(selectedItem._id),
          },
        ]}
      />

      <Modal visible={modalVisible} animationType="fade" transparent>
        <KeyboardAvoidingView
          style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {editingId ? 'Edit Savings' : 'Add Savings'}
            </Text>

            <DateField date={savingDate} onChange={setSavingDate} label="Date" />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Title</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder="Title"
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={setTitle}
              autoFocus={!editingId}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Amount (Rs.)</Text>
            <TextInput
              style={[styles.input, styles.amountInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>From vault</Text>
            <View style={styles.vaultRow}>
              {[
                { key: 'bank', label: 'Bank', icon: 'card' },
                { key: 'cash', label: 'Cash', icon: 'cash' },
              ].map((v) => (
                <TouchableOpacity
                  key={v.key}
                  onPress={() => setSourceVault(v.key)}
                  style={[
                    styles.vaultBtn,
                    {
                      backgroundColor: sourceVault === v.key ? colors.success + '20' : colors.background,
                      borderColor: sourceVault === v.key ? colors.success : colors.border,
                    },
                  ]}
                >
                  <Ionicons name={v.icon} size={18} color={sourceVault === v.key ? colors.success : colors.textMuted} />
                  <Text style={{ color: sourceVault === v.key ? colors.success : colors.text, fontWeight: '600' }}>
                    {v.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: colors.background }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.success }, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>Save</Text>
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
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 14, marginBottom: spacing.md },
  heroCard: { borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  heroAmount: { color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 4 },
  heroSub: { color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: spacing.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  empty: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyText: { fontSize: 16, fontWeight: '600', marginTop: spacing.sm },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, gap: spacing.sm },
  itemIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  itemInfo: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '600' },
  itemAmount: { fontSize: 15, fontWeight: '700' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modal: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, paddingBottom: spacing.xl },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: spacing.md },
  label: { fontSize: 14, fontWeight: '600', marginBottom: spacing.sm, marginTop: spacing.sm },
  input: { borderRadius: radius.md, padding: spacing.md, borderWidth: 1, fontSize: 16 },
  amountInput: { fontSize: 28, fontWeight: '700', textAlign: 'center' },
  vaultRow: { flexDirection: 'row', gap: spacing.sm },
  vaultBtn: { flex: 1, alignItems: 'center', padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, gap: 4 },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  cancelBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  saveBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
