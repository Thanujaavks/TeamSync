import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Comment } from '../../types';
import { colors, typography, spacing, radius, shadows } from '../../constants/theme';

interface CommentItemProps {
  comment: Comment;
  isOptimistic?: boolean;
}

function timeAgo(dateStr: string): string {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#DB2777', '#D97706',
  '#16A34A', '#0891B2', '#DC2626', '#6366F1',
];

function avatarColor(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) & 0xffff;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function CommentItem({ comment, isOptimistic = false }: CommentItemProps) {
  const authorName = comment.author?.name ?? 'Unknown';
  const initials = getInitials(authorName);
  const bgColor = avatarColor(authorName);

  return (
    <View style={[styles.container, isOptimistic && styles.optimistic]}>
      {/* Avatar */}
      <View style={[styles.avatar, { backgroundColor: bgColor }]}>
        <Text style={styles.avatarText}>{initials}</Text>
      </View>

      {/* Bubble */}
      <View style={styles.bubble}>
        <View style={styles.bubbleHeader}>
          <Text style={styles.authorName}>{authorName}</Text>
          <Text style={styles.timestamp}>{timeAgo(comment.createdAt)}</Text>
        </View>
        <Text style={styles.body}>{comment.body}</Text>
        {isOptimistic && <Text style={styles.sendingLabel}>Sending…</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'flex-start',
  },
  optimistic: { opacity: 0.6 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 2,
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  bubble: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderTopLeftRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.xs,
    ...shadows.sm,
  },
  bubbleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authorName: {
    ...typography.captionMedium,
    color: colors.neutral800,
  },
  timestamp: {
    ...typography.small,
    color: colors.neutral400,
  },
  body: {
    ...typography.body,
    color: colors.neutral700,
    lineHeight: 22,
  },
  sendingLabel: {
    ...typography.caption,
    color: colors.neutral400,
    fontStyle: 'italic',
    marginTop: 2,
  },
});
