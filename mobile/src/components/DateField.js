import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Modal, TextInput } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';

function formatDisplayDate(date) {
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function toInputValue(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function DateField({ date, onChange, label = 'Date' }) {
  const { colors } = useTheme();
  const [show, setShow] = useState(false);
  const [tempDate, setTempDate] = useState(date);
  const [webInput, setWebInput] = useState(toInputValue(date));

  const openPicker = () => {
    setTempDate(date);
    setWebInput(toInputValue(date));
    setShow(true);
  };

  const confirmIOS = () => {
    onChange(tempDate);
    setShow(false);
  };

  const confirmWeb = () => {
    const parsed = new Date(webInput + 'T12:00:00');
    if (!isNaN(parsed.getTime())) onChange(parsed);
    setShow(false);
  };

  const onPickerChange = (event, selected) => {
    if (Platform.OS === 'android') {
      setShow(false);
      if (event.type === 'set' && selected) onChange(selected);
      return;
    }
    if (selected) setTempDate(selected);
  };

  return (
    <View style={styles.wrap}>
      {label ? (
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      ) : null}
      <TouchableOpacity
        style={[styles.field, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={openPicker}
        activeOpacity={0.7}
      >
        <Text style={[styles.dateText, { color: colors.text }]}>{formatDisplayDate(date)}</Text>
        <Ionicons name="calendar-outline" size={22} color={colors.primary} />
      </TouchableOpacity>

      {show && Platform.OS === 'android' && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={onPickerChange}
          maximumDate={new Date()}
        />
      )}

      {show && Platform.OS === 'ios' && (
        <Modal transparent animationType="fade">
          <View style={styles.sheetOverlay}>
            <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
              <View style={styles.sheetHeader}>
                <TouchableOpacity onPress={() => setShow(false)}>
                  <Text style={{ color: colors.textMuted, fontSize: 16 }}>Cancel</Text>
                </TouchableOpacity>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>Select date</Text>
                <TouchableOpacity onPress={confirmIOS}>
                  <Text style={{ color: colors.primary, fontSize: 16, fontWeight: '700' }}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={onPickerChange}
                maximumDate={new Date()}
                style={{ height: 200 }}
              />
            </View>
          </View>
        </Modal>
      )}

      {show && Platform.OS === 'web' && (
        <Modal transparent animationType="fade">
          <View style={styles.sheetOverlay}>
            <View style={[styles.webBox, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>Select date</Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: spacing.sm }}>
                Format: YYYY-MM-DD
              </Text>
              <TextInput
                style={[styles.webInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                value={webInput}
                onChangeText={setWebInput}
                placeholder="2026-07-06"
                placeholderTextColor={colors.textMuted}
              />
              <TouchableOpacity style={[styles.doneBtn, { backgroundColor: colors.primary }]} onPress={confirmWeb}>
                <Text style={styles.doneText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { fontSize: 14, fontWeight: '600', marginBottom: spacing.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  dateText: { fontSize: 15, fontWeight: '600' },
  sheetOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingBottom: spacing.xl },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  sheetTitle: { fontSize: 16, fontWeight: '600' },
  webBox: { margin: spacing.lg, borderRadius: radius.lg, padding: spacing.lg, marginTop: 'auto', marginBottom: 'auto' },
  webInput: { borderRadius: radius.md, padding: spacing.md, borderWidth: 1, fontSize: 16, marginBottom: spacing.md },
  doneBtn: { padding: spacing.md, borderRadius: radius.md, alignItems: 'center' },
  doneText: { color: '#fff', fontWeight: '700' },
});
