import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { ICON_MAP } from '../theme/categoryOptions';
import { radius, spacing } from '../theme/colors';

export default function CategoryChip({ category, selected, size = 'md' }) {
  const { colors } = useTheme();
  const iconName = ICON_MAP[category.icon] || 'pricetag';
  const isSmall = size === 'sm';

  return (
    <View
      style={[
        styles.chip,
        isSmall && styles.chipSmall,
        {
          borderColor: selected ? category.color : colors.border,
          backgroundColor: selected ? category.color + '22' : colors.surfaceElevated,
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: category.color + '30' }]}>
        <Ionicons name={iconName} size={isSmall ? 14 : 18} color={category.color} />
      </View>
      <Text
        style={[
          styles.label,
          isSmall && styles.labelSmall,
          { color: selected ? category.color : colors.text },
          selected && { fontWeight: '600' },
        ]}
        numberOfLines={1}
      >
        {category.name}
      </Text>
    </View>
  );
}

export function CategoryBadge({ category }) {
  const { colors } = useTheme();
  const iconName = ICON_MAP[category?.icon] || 'pricetag';
  const color = category?.color || colors.primary;

  return (
    <View style={[styles.badge, { backgroundColor: color + '22' }]}>
      <Ionicons name={iconName} size={14} color={color} />
      <Text style={[styles.badgeText, { color }]}>{category?.name || 'Other'}</Text>
    </View>
  );
}

export function CategoryIcon({ category, size = 40 }) {
  const iconName = ICON_MAP[category?.icon] || 'pricetag';
  const color = category?.color || '#6366F1';

  return (
    <View
      style={[
        styles.categoryIcon,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color + '25',
        },
      ]}
    >
      <Ionicons name={iconName} size={size * 0.45} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1.5,
    gap: spacing.sm,
  },
  chipSmall: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
  labelSmall: {
    fontSize: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  categoryIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
