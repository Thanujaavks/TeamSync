'use client';

import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Comment, Task } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { timeAgo } from '@/lib/utils';

interface CommentThreadProps {
  taskId: string;
  comments: Comment[];
  currentUserId?: string;
}

interface OptimisticComment extends Comment {
  _optimistic?: boolean;
}

export function CommentThread({ taskId, comments, currentUserId }: CommentThreadProps) {
  const [body, setBody] = useState('');
  const qc = useQueryClient();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const mutation = useMutation({
    mutationFn: (text: string) =>
      api.post<Comment>(`/tasks/${taskId}/comments`, { body: text }).then((r) => r.data),

    onMutate: async (text) => {
      await qc.cancelQueries({ queryKey: ['task', taskId] });
      const snapshot = qc.getQueryData<Task>(['task', taskId]);

      const optimistic: OptimisticComment = {
        id: `opt-${Date.now()}`,
        taskId,
        authorId: currentUserId ?? '',
        body: text,
        createdAt: new Date().toISOString(),
        _optimistic: true,
        author: snapshot?.assignee
          ? undefined
          : undefined,
      };

      qc.setQueryData<Task>(['task', taskId], (old) =>
        old ? { ...old, comments: [...(old.comments ?? []), optimistic] } : old
      );
      setBody('');
      return { snapshot };
    },

    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) qc.setQueryData(['task', taskId], ctx.snapshot);
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['task', taskId] });
    },
  });

  const handleSubmit = () => {
    const trimmed = body.trim();
    if (!trimmed || mutation.isPending) return;
    mutation.mutate(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Comment list */}
      {comments.length === 0 ? (
        <p className="text-[13px] text-neutral-400 text-center py-6 bg-neutral-50 rounded-lg">
          No comments yet. Start the conversation!
        </p>
      ) : (
        <ul className="space-y-4">
          {comments.map((comment) => {
            const opt = (comment as OptimisticComment)._optimistic;
            return (
              <li key={comment.id} className={opt ? 'opacity-60' : 'animate-slide-up'}>
                <div className="flex gap-3">
                  <Avatar name={comment.author?.name ?? 'User'} size="sm" className="shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="bg-white border border-neutral-100 rounded-lg rounded-tl-none p-3 shadow-card">
                      <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <span className="text-[13px] font-semibold text-neutral-800">
                          {comment.author?.name ?? 'Unknown'}
                        </span>
                        <span className="text-[11px] text-neutral-400 shrink-0">
                          {opt ? 'Sending…' : timeAgo(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-[14px] text-neutral-700 leading-relaxed whitespace-pre-wrap break-words">
                        {comment.body}
                      </p>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Input */}
      <div className="flex gap-3 items-end pt-2 border-t border-neutral-100">
        <div className="flex-1 min-w-0 relative">
          <textarea
            ref={textareaRef}
            rows={2}
            placeholder="Write a comment… (Ctrl+Enter to send)"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full resize-none rounded-lg border border-neutral-200 px-3 py-2.5 text-[14px] text-neutral-900 placeholder:text-neutral-400
              outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all bg-white"
          />
        </div>
        <button
          onClick={handleSubmit}
          disabled={!body.trim() || mutation.isPending}
          className="h-10 w-10 rounded-full bg-primary text-white flex items-center justify-center shrink-0
            hover:bg-primary-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {mutation.isPending
            ? <Loader2 size={16} className="animate-spin" />
            : <Send size={15} />
          }
        </button>
      </div>
    </div>
  );
}
