import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { getTask, updateTask, addComment } from '../../../services/taskService';
import { CommentItem } from '../../../components/tasks/CommentItem';
import { StatusBadge, PriorityBadge, priorityAccentColor } from '../../../components/ui/Badge';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { Button } from '../../../components/ui/Button';
import { colors, typography, spacing, radius, shadows } from '../../../constants/theme';
import { Task, Comment, TaskStatus } from '../../../types';
import { useAuthStore } from '../../../store/authStore';

const STATUS_OPTIONS: { value: TaskStatus; label: string; icon: string }[] = [
  { value: 'TODO', label: 'To Do', icon: 'ellipse-outline' },
  { value: 'IN_PROGRESS', label: 'In Progress', icon: 'time-outline' },
  { value: 'DONE', label: 'Done', icon: 'checkmark-circle' },
];

function formatDate(dateStr: string | null): string {
  if (!dateStr) return 'No due date';
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const inputRef = useRef<TextInput>(null);
  const [commentText, setCommentText] = useState('');
  const [showStatusPicker, setShowStatusPicker] = useState(false);

  // ── Fetch task ─────────────────────────────────────────────────────────────
  const {
    data: task,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['task', id],
    queryFn: () => getTask(id!),
    enabled: !!id,
  });

  // ── Update status mutation ─────────────────────────────────────────────────
  const statusMutation = useMutation({
    mutationFn: (status: TaskStatus) => updateTask(id!, { status }),
    onMutate: async (newStatus) => {
      await qc.cancelQueries({ queryKey: ['task', id] });
      const snapshot = qc.getQueryData<Task>(['task', id]);
      qc.setQueryData<Task>(['task', id], (old) =>
        old ? { ...old, status: newStatus } : old
      );
      return { snapshot };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) qc.setQueryData(['task', id], ctx.snapshot);
      Alert.alert('Error', 'Failed to update status. Please try again.');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['task', id] });
      qc.invalidateQueries({ queryKey: ['my-tasks'] });
      setShowStatusPicker(false);
    },
  });

  // ── Add comment mutation (optimistic) ─────────────────────────────────────
  const commentMutation = useMutation({
    mutationFn: (body: string) => addComment(id!, body),
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: ['task', id] });
      const snapshot = qc.getQueryData<Task>(['task', id]);

      const optimisticComment: Comment = {
        id: `optimistic-${Date.now()}`,
        taskId: id!,
        authorId: user?.id ?? '',
        author: user ?? undefined,
        body,
        createdAt: new Date().toISOString(),
      };

      qc.setQueryData<Task>(['task', id], (old) => {
        if (!old) return old;
        return {
          ...old,
          comments: [...(old.comments ?? []), optimisticComment],
        };
      });

      setCommentText('');
      return { snapshot };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) qc.setQueryData(['task', id], ctx.snapshot);
      Alert.alert('Error', 'Failed to post comment. Please try again.');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['task', id] });
    },
  });

  const handleAddComment = () => {
    const trimmed = commentText.trim();
    if (!trimmed) return;
    commentMutation.mutate(trimmed);
    inputRef.current?.blur();
  };

  // ── Loading / Error states ─────────────────────────────────────────────────
  if (isLoading) return <LoadingSpinner fullScreen message="Loading task…" />;

  if (isError || !task) {
    return (
      <View style={[styles.root, styles.centered, { paddingTop: insets.top }]}>
        <Ionicons name="warning-outline" size={48} color={colors.neutral300} />
        <Text style={styles.errTitle}>Task not found</Text>
        <Text style={styles.errSub}>This task may have been deleted.</Text>
        <Button label="Go back" variant="outline" onPress={() => router.back()} style={{ marginTop: spacing.xl }} />
      </View>
    );
  }

  const accentColor = priorityAccentColor(task.priority);
  const isSubmittingComment = commentMutation.isPending;
  const comments = task.comments ?? [];

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* ── Navigation bar ────────────────────────────────────────────── */}
      <View style={[styles.navbar, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable style={styles.backBtn} onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="arrow-back" size={22} color={colors.neutral700} />
        </Pressable>
        <Text style={styles.navTitle} numberOfLines={1}>Task Detail</Text>
        <Pressable style={styles.backBtn} onPress={() => refetch()} hitSlop={8}>
          <Ionicons name="refresh-outline" size={20} color={colors.neutral500} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Task header card ──────────────────────────────────────── */}
        <View style={[styles.headerCard, { borderTopColor: accentColor }]}>
          <View style={styles.badges}>
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </View>
          <Text style={styles.taskTitle}>{task.title}</Text>
          {task.description ? (
            <Text style={styles.taskDescription}>{task.description}</Text>
          ) : (
            <Text style={styles.noDescription}>No description provided</Text>
          )}
        </View>

        {/* ── Meta info card ────────────────────────────────────────── */}
        <View style={styles.metaCard}>
          <View style={styles.metaRow}>
            <View style={styles.metaIcon}>
              <Ionicons name="calendar-outline" size={16} color={colors.neutral500} />
            </View>
            <View>
              <Text style={styles.metaLabel}>Due Date</Text>
              <Text
                style={[
                  styles.metaValue,
                  task.dueDate &&
                    new Date(task.dueDate) < new Date() &&
                    task.status !== 'DONE' &&
                    styles.metaOverdue,
                ]}
              >
                {formatDate(task.dueDate)}
              </Text>
            </View>
          </View>

          <View style={styles.metaDivider} />

          <View style={styles.metaRow}>
            <View style={styles.metaIcon}>
              <Ionicons name="person-outline" size={16} color={colors.neutral500} />
            </View>
            <View>
              <Text style={styles.metaLabel}>Assignee</Text>
              <Text style={styles.metaValue}>
                {task.assignee?.name ?? 'Unassigned'}
              </Text>
            </View>
          </View>

          <View style={styles.metaDivider} />

          <View style={styles.metaRow}>
            <View style={styles.metaIcon}>
              <Ionicons name="time-outline" size={16} color={colors.neutral500} />
            </View>
            <View>
              <Text style={styles.metaLabel}>Last updated</Text>
              <Text style={styles.metaValue}>
                {new Date(task.updatedAt).toLocaleDateString('en-US', {
                  month: 'short', day: 'numeric', year: 'numeric',
                })}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Status picker ─────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Update Status</Text>
          <View style={styles.statusOptions}>
            {STATUS_OPTIONS.map((opt) => {
              const isSelected = task.status === opt.value;
              const isPending = statusMutation.isPending && statusMutation.variables === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  style={[styles.statusOption, isSelected && styles.statusOptionActive]}
                  onPress={() => !isSelected && statusMutation.mutate(opt.value)}
                  disabled={statusMutation.isPending}
                >
                  {isPending ? (
                    <ActivityIndicator size="small" color={isSelected ? colors.white : colors.primary} />
                  ) : (
                    <Ionicons
                      name={opt.icon as any}
                      size={16}
                      color={isSelected ? colors.white : colors.neutral500}
                    />
                  )}
                  <Text style={[styles.statusOptionLabel, isSelected && styles.statusOptionLabelActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* ── Comments section ──────────────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.commentHeader}>
            <Text style={styles.sectionTitle}>Comments</Text>
            <View style={styles.commentCount}>
              <Text style={styles.commentCountText}>{comments.length}</Text>
            </View>
          </View>

          {comments.length === 0 ? (
            <View style={styles.noComments}>
              <Ionicons name="chatbubbles-outline" size={28} color={colors.neutral300} />
              <Text style={styles.noCommentsText}>No comments yet. Be the first!</Text>
            </View>
          ) : (
            <View style={styles.commentsList}>
              {comments.map((comment) => (
                <CommentItem
                  key={comment.id}
                  comment={comment}
                  isOptimistic={comment.id.startsWith('optimistic-')}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* ── Comment input bar ─────────────────────────────────────────── */}
      <View style={[styles.commentBar, { paddingBottom: insets.bottom + spacing.sm }]}>
        <View style={styles.commentInputWrapper}>
          <View style={styles.miniAvatar}>
            <Text style={styles.miniAvatarText}>
              {(user?.name ?? 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
          <TextInput
            ref={inputRef}
            style={styles.commentInput}
            placeholder="Add a comment…"
            placeholderTextColor={colors.neutral400}
            value={commentText}
            onChangeText={setCommentText}
            multiline
            maxLength={500}
            returnKeyType="default"
          />
          <Pressable
            style={[
              styles.sendBtn,
              (!commentText.trim() || isSubmittingComment) && styles.sendBtnDisabled,
            ]}
            onPress={handleAddComment}
            disabled={!commentText.trim() || isSubmittingComment}
          >
            {isSubmittingComment ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Ionicons name="send" size={16} color={colors.white} />
            )}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.neutral50 },
  centered: { alignItems: 'center', justifyContent: 'center' },
  errTitle: { ...typography.h2, color: colors.neutral700, marginTop: spacing.lg },
  errSub: { ...typography.body, color: colors.neutral400 },

  // Navbar
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral100,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.neutral100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    ...typography.bodyMedium,
    color: colors.neutral700,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: spacing.md,
  },

  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, gap: spacing.lg },

  // Header card
  headerCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.xl,
    borderTopWidth: 4,
    gap: spacing.md,
    ...shadows.md,
  },
  badges: { flexDirection: 'row', gap: spacing.sm },
  taskTitle: { ...typography.h2, color: colors.neutral900, lineHeight: 30 },
  taskDescription: { ...typography.body, color: colors.neutral600, lineHeight: 24 },
  noDescription: { ...typography.body, color: colors.neutral400, fontStyle: 'italic' },

  // Meta card
  metaCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.lg,
    ...shadows.sm,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  metaIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.neutral100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaLabel: { ...typography.caption, color: colors.neutral400, marginBottom: 2 },
  metaValue: { ...typography.bodyMedium, color: colors.neutral800 },
  metaOverdue: { color: colors.danger },
  metaDivider: { height: 1, backgroundColor: colors.neutral100, marginVertical: 2 },

  // Section
  section: { gap: spacing.md },
  sectionTitle: { ...typography.h3, color: colors.neutral800 },

  // Status options
  statusOptions: { flexDirection: 'row', gap: spacing.sm },
  statusOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.neutral200,
    ...shadows.sm,
  },
  statusOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  statusOptionLabel: { ...typography.captionMedium, color: colors.neutral600 },
  statusOptionLabelActive: { color: colors.white },

  // Comments
  commentHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  commentCount: {
    backgroundColor: colors.primaryMid,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 24,
    alignItems: 'center',
  },
  commentCountText: { ...typography.small, color: colors.primary },
  noComments: {
    alignItems: 'center',
    paddingVertical: spacing['2xl'],
    gap: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.md,
  },
  noCommentsText: { ...typography.body, color: colors.neutral400 },
  commentsList: {
    backgroundColor: colors.neutral100,
    borderRadius: radius.md,
    overflow: 'hidden',
    paddingVertical: spacing.sm,
  },

  // Comment bar
  commentBar: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.neutral200,
    padding: spacing.md,
    ...shadows.md,
  },
  commentInputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    backgroundColor: colors.neutral100,
    borderRadius: radius.xl,
    padding: spacing.sm,
    paddingLeft: spacing.md,
  },
  miniAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    flexShrink: 0,
  },
  miniAvatarText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  commentInput: {
    flex: 1,
    ...typography.body,
    color: colors.neutral900,
    maxHeight: 100,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sendBtnDisabled: { backgroundColor: colors.neutral300 },
});
