import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { getMyTasks, getCachedTasks } from '../../services/taskService';
import { useOffline } from '../../hooks/useOffline';
import { TaskCard } from '../../components/tasks/TaskCard';
import { OfflineBanner } from '../../components/OfflineBanner';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { colors, typography, spacing, radius, shadows } from '../../constants/theme';
import { Task, TaskStatus } from '../../types';

type FilterTab = 'ALL' | TaskStatus;

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'TODO', label: 'To Do' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'DONE', label: 'Done' },
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function getInitials(name: string): string {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

export default function TaskListScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { isOffline } = useOffline();
  const [activeFilter, setActiveFilter] = useState<FilterTab>('ALL');
  const [cachedAt, setCachedAt] = useState<number | null>(null);

  // ── Data fetching ──────────────────────────────────────────────────────────
  const {
    data: tasks,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['my-tasks'],
    queryFn: async () => {
      if (isOffline) {
        const cache = await getCachedTasks();
        if (cache) {
          setCachedAt(cache.cachedAt);
          return cache.data;
        }
        return [];
      }
      const data = await getMyTasks();
      setCachedAt(null);
      return data;
    },
    placeholderData: (prev) => prev,
  });

  const filteredTasks: Task[] = (tasks ?? []).filter((t) =>
    activeFilter === 'ALL' ? true : t.status === activeFilter
  );

  const onRefresh = useCallback(async () => {
    if (!isOffline) await refetch();
  }, [isOffline, refetch]);

  // ── Render helpers ─────────────────────────────────────────────────────────
  const renderTask = useCallback(
    ({ item }: { item: Task }) => (
      <TaskCard
        task={item}
        onPress={() => router.push(`/(app)/tasks/${item.id}`)}
      />
    ),
    []
  );

  const renderEmpty = () => {
    if (isLoading) return null;
    if (isOffline && !tasks?.length) {
      return (
        <EmptyState
          icon="cloud-offline-outline"
          title="No cached data"
          description="You're offline and there's no cached task data yet. Connect to the internet and pull to refresh."
        />
      );
    }
    return (
      <EmptyState
        icon="checkmark-circle-outline"
        title={activeFilter === 'ALL' ? 'No tasks assigned' : `No ${activeFilter.replace('_', ' ').toLowerCase()} tasks`}
        description="When tasks are assigned to you they'll appear here."
      />
    );
  };

  const taskCount = tasks?.length ?? 0;
  const doneCount = tasks?.filter((t) => t.status === 'DONE').length ?? 0;
  const progress = taskCount > 0 ? doneCount / taskCount : 0;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <OfflineBanner isOffline={isOffline} cachedAt={cachedAt} />

      {/* ── Header ──────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user?.name ?? 'U')}</Text>
          </View>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.userName}>{user?.name ?? 'Team member'}</Text>
          </View>
        </View>
        <Pressable style={styles.logoutBtn} onPress={logout} hitSlop={8}>
          <Ionicons name="log-out-outline" size={22} color={colors.neutral500} />
        </Pressable>
      </View>

      {/* ── Progress summary ─────────────────────────────────────────── */}
      {taskCount > 0 && (
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>
              {doneCount} of {taskCount} tasks complete
            </Text>
            <Text style={styles.progressPercent}>{Math.round(progress * 100)}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
        </View>
      )}

      {/* ── Filter tabs ──────────────────────────────────────────────── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsScroll}
        contentContainerStyle={styles.tabsContent}
      >
        {FILTER_TABS.map((tab) => {
          const count = tab.key === 'ALL'
            ? taskCount
            : (tasks ?? []).filter((t) => t.status === tab.key).length;
          const isActive = activeFilter === tab.key;
          return (
            <Pressable
              key={tab.key}
              style={[styles.tab, isActive && styles.tabActive]}
              onPress={() => setActiveFilter(tab.key)}
            >
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
              {count > 0 && (
                <View style={[styles.tabBadge, isActive && styles.tabBadgeActive]}>
                  <Text style={[styles.tabBadgeText, isActive && styles.tabBadgeTextActive]}>
                    {count}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {/* ── Task list ────────────────────────────────────────────────── */}
      {isLoading ? (
        <LoadingSpinner message="Loading your tasks…" />
      ) : isError ? (
        <EmptyState
          icon="warning-outline"
          title="Failed to load tasks"
          description={(error as Error)?.message ?? 'Something went wrong. Pull to refresh.'}
          actionLabel="Retry"
          onAction={() => refetch()}
        />
      ) : (
        <FlatList
          data={filteredTasks}
          keyExtractor={(item) => item.id}
          renderItem={renderTask}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + spacing.xl },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !isLoading}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ItemSeparatorComponent={() => <View style={{ height: 0 }} />}
        />
      )}

      {/* ── Offline cached badge ─────────────────────────────────────── */}
      {isOffline && cachedAt && (
        <View style={[styles.cachedBadge, { bottom: insets.bottom + spacing.xl }]}>
          <Ionicons name="time-outline" size={12} color={colors.neutral500} />
          <Text style={styles.cachedText}>Showing cached data</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.neutral50 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral100,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primaryMid,
  },
  avatarText: { fontSize: 15, fontWeight: '700', color: colors.primary },
  greeting: { ...typography.caption, color: colors.neutral500 },
  userName: { ...typography.bodyMedium, color: colors.neutral900 },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.neutral100,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Progress card
  progressCard: {
    backgroundColor: colors.white,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.md,
    ...shadows.sm,
    gap: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: { ...typography.captionMedium, color: colors.neutral600 },
  progressPercent: { ...typography.captionMedium, color: colors.primary },
  progressTrack: {
    height: 6,
    backgroundColor: colors.neutral100,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },

  // Filter tabs
  tabsScroll: { flexGrow: 0, marginTop: spacing.lg },
  tabsContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm - 1,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.neutral200,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabLabel: { ...typography.captionMedium, color: colors.neutral600 },
  tabLabelActive: { color: colors.white },
  tabBadge: {
    backgroundColor: colors.neutral100,
    borderRadius: radius.full,
    paddingHorizontal: 6,
    paddingVertical: 1,
    minWidth: 20,
    alignItems: 'center',
  },
  tabBadgeActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  tabBadgeText: { ...typography.small, color: colors.neutral500 },
  tabBadgeTextActive: { color: colors.white },

  // List
  listContent: { paddingTop: spacing.md },

  // Offline cached badge
  cachedBadge: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.neutral800,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    ...shadows.md,
  },
  cachedText: { ...typography.small, color: colors.neutral300 },
});
