import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import { radius, shadows, spacing } from '../theme/colors';

export default function GradientCard({ children, style, colors: customColors }) {
  const { colors } = useTheme();
  const gradientColors = customColors || [colors.gradientStart, colors.gradientEnd];

  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.gradient, style]}
    >
      {children}
    </LinearGradient>
  );
}

export function Card({ children, style }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  gradient: {
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadows.md,
  },
  card: {
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadows.sm,
  },
});
