import { View, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

export default function ProgressBar({ progress, color, height = 8 }) {
  const { colors } = useTheme();
  const fillColor = color || colors.primary;
  const clamped = Math.min(Math.max(progress, 0), 1);

  return (
    <View
      style={[
        styles.track,
        { height, borderRadius: height / 2, backgroundColor: colors.border },
      ]}
    >
      <View
        style={{
          width: `${clamped * 100}%`,
          backgroundColor: fillColor,
          borderRadius: height / 2,
          height: '100%',
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    overflow: 'hidden',
    width: '100%',
  },
});
