import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import CategoryChip from '../components/CategoryChip';
import ScreenHeader from '../components/ScreenHeader';
import DateField from '../components/DateField';
import BorrowLendTab from '../components/BorrowLendTab';
import { api } from '../api/client';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';
import { alertError } from '../utils/confirm';

function ExpenseForm({ editingExpense, onDone }) {
  const { colors } = useTheme();
  const isEditing = Boolean(editingExpense?._id);
  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [note, setNote] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef(null);
  const skipSuggestionsRef = useRef(false);

  useEffect(() => {
    api.getCategories()
      .then((data) => {
        setCategories(data);
        if (editingExpense) {
          setTitle(editingExpense.title || '');
          setAmount(String(editingExpense.amount ?? ''));
          setSelectedCategory(editingExpense.category?._id || editingExpense.category);
          setPaymentMethod(editingExpense.paymentMethod === 'card' ? 'card' : 'cash');
          setNote(editingExpense.note || '');
          setExpenseDate(editingExpense.date ? new Date(editingExpense.date) : new Date());
        } else if (data.length > 0) {
          setSelectedCategory(data[0]._id);
        }
      })
      .catch(console.error)
      .finally(() => setLoadingCategories(false));
  }, [editingExpense?._id]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (skipSuggestionsRef.current) {
      skipSuggestionsRef.current = false;
      return;
    }
    if (title.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const data = await api.getExpenseSuggestions(title.trim());
        setSuggestions(data);
        setShowSuggestions(data.length > 0);
      } catch {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [title]);

  const applySuggestion = (s) => {
    skipSuggestionsRef.current = true;
    setTitle(s.title);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      alertError('Missing title', 'Please enter what you spent on.');
      return;
    }
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      alertError('Invalid amount', 'Please enter a valid amount.');
      return;
    }
    if (!selectedCategory) {
      alertError('Select category', 'Please choose a category.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        amount: parsedAmount,
        category: selectedCategory,
        note: note.trim(),
        paymentMethod,
        date: expenseDate.toISOString(),
      };

      if (isEditing) {
        await api.updateExpense(editingExpense._id, payload);
      } else {
        await api.createExpense(payload);
      }
      onDone();
    } catch (err) {
      alertError('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loadingCategories) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <LinearGradient
          colors={[colors.gradientStart, colors.gradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.amountCard}
        >
          <Text style={styles.amountLabel}>Amount</Text>
          <TextInput
            style={styles.amountInput}
            placeholder="Rs. 0"
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />
        </LinearGradient>

        <DateField date={expenseDate} onChange={setExpenseDate} label="Date" />

        <Text style={[styles.label, { color: colors.textSecondary }]}>What did you spend on?</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
          placeholder="e.g. Groceries, Uber ride"
          placeholderTextColor={colors.textMuted}
          value={title}
          onChangeText={(t) => {
            skipSuggestionsRef.current = false;
            setTitle(t);
            if (t.trim().length >= 2) setShowSuggestions(true);
          }}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
        />

        {showSuggestions && suggestions.length > 0 && (
          <View style={[styles.suggestionsBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {suggestions.map((s, i) => (
              <TouchableOpacity
                key={`${s.title}-${i}`}
                style={[
                  styles.suggestionItem,
                  i < suggestions.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: 1 },
                ]}
                onPress={() => applySuggestion(s)}
              >
                <Ionicons name="time-outline" size={16} color={colors.textMuted} />
                <Text style={[styles.suggestionTitle, { color: colors.text, flex: 1 }]}>{s.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={[styles.label, { color: colors.textSecondary }]}>Payment method</Text>
        <View style={styles.paymentRow}>
          {[
            { key: 'cash', label: 'Cash', icon: 'cash' },
            { key: 'card', label: 'Card', icon: 'card' },
          ].map((m) => (
            <TouchableOpacity
              key={m.key}
              onPress={() => setPaymentMethod(m.key)}
              style={[
                styles.paymentBtn,
                {
                  backgroundColor: paymentMethod === m.key ? colors.primary + '20' : colors.surface,
                  borderColor: paymentMethod === m.key ? colors.primary : colors.border,
                },
              ]}
            >
              <Ionicons
                name={m.icon}
                size={20}
                color={paymentMethod === m.key ? colors.primary : colors.textMuted}
              />
              <Text
                style={{
                  color: paymentMethod === m.key ? colors.primary : colors.text,
                  fontWeight: paymentMethod === m.key ? '700' : '500',
                }}
              >
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
        <View style={styles.categoryGrid}>
          {categories.map((cat) => (
            <TouchableOpacity key={cat._id} onPress={() => setSelectedCategory(cat._id)}>
              <CategoryChip category={cat} selected={selectedCategory === cat._id} size="sm" />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>Note (optional)</Text>
        <TextInput
          style={[styles.input, styles.noteInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
          placeholder="Any additional details..."
          placeholderTextColor={colors.textMuted}
          value={note}
          onChangeText={setNote}
          multiline
        />
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TouchableOpacity onPress={handleSubmit} disabled={loading} activeOpacity={0.85}>
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={22} color="#fff" />
                <Text style={styles.submitText}>{isEditing ? 'Save Changes' : 'Add Expense'}</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </>
  );
}

export default function AddExpenseScreen({ navigation, route }) {
  const { colors } = useTheme();
  const editingExpense = route.params?.expense;
  const isEditing = Boolean(editingExpense?._id);
  const [activeTab, setActiveTab] = useState(route.params?.tab === 'borrow' ? 'borrow' : 'expense');

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <ScreenHeader
        navigation={navigation}
        title={isEditing ? 'Edit Expense' : 'Record'}
      />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {!isEditing && (
          <View style={[styles.tabRow, { borderBottomColor: colors.border }]}>
            {[
              { key: 'expense', label: 'Expense' },
              { key: 'borrow', label: 'Borrow / Lend' },
            ].map((tab) => (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[
                  styles.tabBtn,
                  activeTab === tab.key && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
                ]}
              >
                <Text
                  style={{
                    color: activeTab === tab.key ? colors.primary : colors.textSecondary,
                    fontWeight: activeTab === tab.key ? '700' : '500',
                    fontSize: 15,
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {isEditing || activeTab === 'expense' ? (
          <ExpenseForm
            editingExpense={editingExpense}
            onDone={() => navigation.goBack()}
          />
        ) : (
          <BorrowLendTab />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1 },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: spacing.md },
  scroll: { padding: spacing.md, paddingBottom: spacing.md },
  amountCard: { borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, alignItems: 'center' },
  amountLabel: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: spacing.sm },
  amountInput: { fontSize: 40, fontWeight: '800', color: '#fff', textAlign: 'center', width: '100%' },
  label: { fontSize: 14, fontWeight: '600', marginBottom: spacing.sm, marginTop: spacing.md },
  input: { borderRadius: radius.md, padding: spacing.md, fontSize: 16, borderWidth: 1 },
  suggestionsBox: { borderRadius: radius.md, borderWidth: 1, marginTop: -4, marginBottom: spacing.sm, overflow: 'hidden' },
  suggestionItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.sm },
  suggestionTitle: { fontSize: 15, fontWeight: '600' },
  paymentRow: { flexDirection: 'row', gap: spacing.sm },
  paymentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  noteInput: { minHeight: 80, textAlignVertical: 'top' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  footer: { padding: spacing.md, borderTopWidth: 1 },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.md, borderRadius: radius.md },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
