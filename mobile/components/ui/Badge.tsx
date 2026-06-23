import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, typography } from '../../constants/theme';
import { TaskStatus, TaskPriority } from '../../types';

// ── Status Badge ─────────────────────────────────────────────────────────────

interface StatusBadgeProps {
  status: TaskStatus;
  style?: ViewStyle;
}

const STATUS_CONFIG: Record<TaskStatus, { label: string; bg: string; text: string; dot: string }> = {
  TODO: { label: 'To Do', bg: colors.neutral100, text: colors.neutral600, dot: colors.neutral400 },
  IN_PROGRESS: { label: 'In Progress', bg: colors.primaryMid, text: colors.primaryDark, dot: colors.primary },
  DONE: { label: 'Done', bg: colors.successMid, text: colors.success, dot: colors.success },
};

export function StatusBadge({ status, style }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status];
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }, style]}>
      <View style={[styles.dot, { backgroundColor: cfg.dot }]} />
      <Text style={[styles.badgeText, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
}

// ── Priority Badge ────────────────────────────────────────────────────────────

interface PriorityBadgeProps {
  priority: TaskPriority;
  style?: ViewStyle;
}

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; bg: string; text: string; border: string }> = {
  LOW: { label: 'Low', bg: colors.neutral50, text: colors.neutral500, border: colors.neutral300 },
  MEDIUM: { label: 'Medium', bg: colors.warningLight, text: colors.warning, border: colors.warningMid },
  HIGH: { label: 'High', bg: colors.dangerLight, text: colors.danger, border: colors.dangerMid },
};

export function PriorityBadge({ priority, style }: PriorityBadgeProps) {
  const cfg = PRIORITY_CONFIG[priority];
  return (
    <View style={[styles.badge, styles.priorityBadge, { backgroundColor: cfg.bg, borderColor: cfg.border }, style]}>
      <Text style={[styles.badgeText, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
}

// ── Priority Accent Bar (left border color for cards) ────────────────────────

export function priorityAccentColor(priority: TaskPriority): string {
  return { LOW: colors.neutral300, MEDIUM: colors.warning, HIGH: colors.danger }[priority];
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    gap: 5,
    alignSelf: 'flex-start',
  },
  priorityBadge: {
    borderWidth: 1,
    borderRadius: radius.xs,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    ...typography.small,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
