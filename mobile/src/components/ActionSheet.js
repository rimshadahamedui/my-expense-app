import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { spacing, radius } from '../theme/colors';

export default function ActionSheet({
  visible,
  onClose,
  title,
  message,
  actions = [],
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const handleAction = (action) => {
    onClose();
    action.onPress?.();
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              paddingBottom: Math.max(insets.bottom, spacing.md),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          {(title || message) && (
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              {title ? (
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
                  {title}
                </Text>
              ) : null}
              {message ? (
                <Text style={[styles.message, { color: colors.textSecondary }]}>
                  {message}
                </Text>
              ) : null}
            </View>
          )}

          <View style={[styles.group, { backgroundColor: colors.surface }]}>
            {actions.map((action, index) => (
              <TouchableOpacity
                key={action.label}
                style={[
                  styles.action,
                  index < actions.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                ]}
                onPress={() => handleAction(action)}
                activeOpacity={0.6}
              >
                {action.icon ? (
                  <Ionicons
                    name={action.icon}
                    size={22}
                    color={action.destructive ? colors.danger : colors.primary}
                  />
                ) : null}
                <Text
                  style={[
                    styles.actionLabel,
                    { color: action.destructive ? colors.danger : colors.text },
                  ]}
                >
                  {action.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.cancelBtn, { backgroundColor: colors.surface }]}
            onPress={onClose}
            activeOpacity={0.6}
          >
            <Text style={[styles.cancelLabel, { color: colors.text }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  header: {
    alignItems: 'center',
    paddingBottom: spacing.md,
    marginBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  group: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
  },
  actionLabel: {
    fontSize: 17,
    fontWeight: '600',
  },
  cancelBtn: {
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
  },
  cancelLabel: {
    fontSize: 17,
    fontWeight: '600',
  },
});
