import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Task } from '../../types';
import { StatusBadge, PriorityBadge, priorityAccentColor } from '../ui/Badge';
import { colors, typography, spacing, radius, shadows } from '../../constants/theme';

interface TaskCardProps {
  task: Task;
  onPress: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function formatDueDate(dateStr: string | null): { label: string; isOverdue: boolean } | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  const now = new Date();
  const isOverdue = date < now;

  const diff = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diff === 0) return { label: 'Due today', isOverdue: false };
  if (diff === 1) return { label: 'Due tomorrow', isOverdue: false };
  if (diff === -1) return { label: 'Yesterday', isOverdue: true };
  if (isOverdue) return { label: `${Math.abs(diff)}d overdue`, isOverdue: true };
  if (diff <= 7) return { label: `${diff}d left`, isOverdue: false };

  return {
    label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    isOverdue: false,
  };
}

export function TaskCard({ task, onPress }: TaskCardProps) {
  const scale = useSharedValue(1);
  const dueInfo = formatDueDate(task.dueDate);
  const accentColor = priorityAccentColor(task.priority);
  const commentCount = task._count?.comments ?? task.comments?.length ?? 0;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      style={[styles.card, animatedStyle]}
      onPress={onPress}
      onPressIn={() => { scale.value = withSpring(0.985, { damping: 20 }); }}
      onPressOut={() => { scale.value = withSpring(1, { damping: 20 }); }}
    >
      {/* Priority accent bar */}
      <View style={[styles.accentBar, { backgroundColor: accentColor }]} />

      <View style={styles.body}>
        {/* Header row */}
        <View style={styles.headerRow}>
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
        </View>

        {/* Title */}
        <Text style={styles.title} numberOfLines={2}>
          {task.title}
        </Text>

        {/* Description preview */}
        {task.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {task.description}
          </Text>
        ) : null}

        {/* Footer row */}
        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            {/* Assignee */}
            {task.assignee && (
              <View style={styles.chip}>
                <View style={styles.avatarSmall}>
                  <Text style={styles.avatarSmallText}>
                    {task.assignee.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.chipText} numberOfLines={1}>
                  {task.assignee.name.split(' ')[0]}
                </Text>
              </View>
            )}

            {/* Due date */}
            {dueInfo && (
              <View style={[styles.chip, dueInfo.isOverdue && styles.chipOverdue]}>
                <Ionicons
                  name="calendar-outline"
                  size={12}
                  color={dueInfo.isOverdue ? colors.danger : colors.neutral500}
                />
                <Text
                  style={[
                    styles.chipText,
                    dueInfo.isOverdue && styles.chipTextOverdue,
                  ]}
                >
                  {dueInfo.label}
                </Text>
              </View>
            )}
          </View>

          {/* Comment count */}
          {commentCount > 0 && (
            <View style={styles.chip}>
              <Ionicons name="chatbubble-outline" size={12} color={colors.neutral400} />
              <Text style={styles.chipText}>{commentCount}</Text>
            </View>
          )}
        </View>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    flexDirection: 'row',
    overflow: 'hidden',
    ...shadows.md,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.xs + 2,
  },
  accentBar: {
    width: 4,
    borderTopLeftRadius: radius.md,
    borderBottomLeftRadius: radius.md,
  },
  body: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  title: {
    ...typography.bodySemiBold,
    color: colors.neutral900,
    lineHeight: 22,
  },
  description: {
    ...typography.caption,
    color: colors.neutral500,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  footerLeft: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    flex: 1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.neutral100,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  chipOverdue: {
    backgroundColor: colors.dangerLight,
  },
  chipText: {
    ...typography.small,
    color: colors.neutral500,
  },
  chipTextOverdue: {
    color: colors.danger,
  },
  avatarSmall: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSmallText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.primary,
  },
});
