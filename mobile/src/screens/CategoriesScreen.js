import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/client';
import { useTheme } from '../theme/ThemeContext';
import { COLOR_OPTIONS, ICON_OPTIONS } from '../theme/categoryOptions';
import { CategoryIcon } from '../components/CategoryChip';
import { spacing, radius } from '../theme/colors';
import { confirmAction, alertError } from '../utils/confirm';

export default function CategoriesScreen() {
  const { colors } = useTheme();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[0]);
  const [selectedIcon, setSelectedIcon] = useState(ICON_OPTIONS[0].key);
  const [saving, setSaving] = useState(false);

  const loadCategories = async () => {
    try {
      const data = await api.getCategories();
      setCategories(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [])
  );

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setSelectedColor(COLOR_OPTIONS[0]);
    setSelectedIcon(ICON_OPTIONS[0].key);
    setModalVisible(true);
  };

  const openEdit = (category) => {
    setEditingId(category._id);
    setName(category.name);
    setSelectedColor(category.color);
    setSelectedIcon(category.icon || ICON_OPTIONS[0].key);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      alertError('Name required', 'Please enter a category name.');
      return;
    }
    setSaving(true);
    try {
      const body = { name: name.trim(), color: selectedColor, icon: selectedIcon };
      if (editingId) {
        await api.updateCategory(editingId, body);
      } else {
        await api.createCategory(body);
      }
      setModalVisible(false);
      loadCategories();
    } catch (err) {
      alertError('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (category) => {
    confirmAction(
      'Delete category',
      `Remove "${category.name}"? Expenses will move to Other.`,
      async () => {
        try {
          await api.deleteCategory(category._id);
          loadCategories();
        } catch (err) {
          alertError('Error', err.message);
        }
      }
    );
  };

  const renderItem = ({ item }) => (
    <View style={[styles.item, { backgroundColor: colors.surface }]}>
      <CategoryIcon category={item} size={44} />
      <View style={styles.itemInfo}>
        <Text style={[styles.itemName, { color: colors.text }]}>{item.name}</Text>
        <View style={[styles.colorBar, { backgroundColor: item.color }]} />
      </View>
      <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
        <Ionicons name="pencil" size={18} color={colors.textSecondary} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
        <Ionicons name="trash-outline" size={18} color={colors.danger} />
      </TouchableOpacity>
    </View>
  );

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
        data={categories}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Text style={[styles.title, { color: colors.text }]}>Categories</Text>
        }
      />

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={openCreate}
      >
        <Ionicons name="add" size={24} color="#fff" />
        <Text style={styles.fabText}>New Category</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="fade" transparent>
        <KeyboardAvoidingView
          style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {editingId ? 'Edit Category' : 'New Category'}
              </Text>

              <View style={styles.preview}>
                <CategoryIcon
                  category={{ name, color: selectedColor, icon: selectedIcon }}
                  size={56}
                />
                <Text style={[styles.previewName, { color: colors.text }]}>
                  {name || 'Category name'}
                </Text>
              </View>

              <Text style={[styles.label, { color: colors.textSecondary }]}>Name</Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
                ]}
                placeholder="Category name"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
              />

              <Text style={[styles.label, { color: colors.textSecondary }]}>Color</Text>
              <View style={styles.colorRow}>
                {COLOR_OPTIONS.map((color) => (
                  <TouchableOpacity
                    key={color}
                    onPress={() => setSelectedColor(color)}
                    style={[
                      styles.colorOption,
                      { backgroundColor: color },
                      selectedColor === color && {
                        borderWidth: 3,
                        borderColor: colors.text,
                      },
                    ]}
                  />
                ))}
              </View>

              <Text style={[styles.label, { color: colors.textSecondary }]}>Icon</Text>
              <View style={styles.iconGrid}>
                {ICON_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setSelectedIcon(opt.key)}
                    style={[
                      styles.iconOption,
                      {
                        backgroundColor:
                          selectedIcon === opt.key ? selectedColor + '30' : colors.background,
                        borderColor: selectedIcon === opt.key ? selectedColor : colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={opt.key}
                      size={22}
                      color={selectedIcon === opt.key ? selectedColor : colors.textMuted}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: colors.background }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.primary }, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.saveText}>Save</Text>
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
  list: { padding: spacing.md, paddingBottom: 100 },
  title: { fontSize: 26, fontWeight: '800', marginBottom: spacing.md },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: '600' },
  colorBar: { height: 3, width: 40, borderRadius: 2, marginTop: 6 },
  actionBtn: { padding: spacing.sm },
  fab: {
    position: 'absolute',
    bottom: spacing.lg,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    elevation: 6,
  },
  fabText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modal: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    maxHeight: '90%',
  },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: spacing.md },
  preview: { alignItems: 'center', marginBottom: spacing.lg },
  previewName: { fontSize: 16, fontWeight: '600', marginTop: spacing.sm },
  label: { fontSize: 14, fontWeight: '600', marginBottom: spacing.sm, marginTop: spacing.sm },
  input: {
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  colorOption: { width: 36, height: 36, borderRadius: 18 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  iconOption: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  cancelBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  cancelText: { fontSize: 16, fontWeight: '600' },
  saveBtn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  saveText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
