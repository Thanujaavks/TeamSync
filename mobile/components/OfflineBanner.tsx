import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing } from '../constants/theme';

interface OfflineBannerProps {
  isOffline: boolean;
  cachedAt?: number | null;
}

export function OfflineBanner({ isOffline, cachedAt }: OfflineBannerProps) {
  const translateY = useSharedValue(-60);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (isOffline) {
      translateY.value = withSpring(0, { damping: 14, stiffness: 120 });
      opacity.value = withTiming(1, { duration: 200 });
    } else {
      translateY.value = withTiming(-60, { duration: 250 });
      opacity.value = withTiming(0, { duration: 200 });
    }
  }, [isOffline, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const cacheLabel = cachedAt
    ? `Cached ${formatCacheAge(cachedAt)}`
    : 'No cached data';

  return (
    <Animated.View style={[styles.banner, animatedStyle]} pointerEvents="none">
      <View style={styles.content}>
        <Ionicons name="cloud-offline-outline" size={16} color={colors.white} />
        <View>
          <Text style={styles.title}>You're offline</Text>
          <Text style={styles.sub}>{cacheLabel}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

function formatCacheAge(timestamp: number): string {
  const diff = (Date.now() - timestamp) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.neutral800,
    zIndex: 999,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    ...typography.captionMedium,
    color: colors.white,
  },
  sub: {
    ...typography.small,
    color: colors.neutral400,
    marginTop: 1,
  },
});
