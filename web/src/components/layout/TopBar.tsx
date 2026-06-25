'use client';

import { Menu, Bell, Search } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { Avatar } from '@/components/ui/Avatar';

interface TopBarProps {
  onMenuClick: () => void;
  title?: string;
  actions?: React.ReactNode;
}

export function TopBar({ onMenuClick, title, actions }: TopBarProps) {
  const { user } = useAuth();

  return (
    <header className="h-14 bg-white border-b border-neutral-100 flex items-center px-4 gap-3 shrink-0">
      {/* Mobile hamburger */}
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 -ml-1 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-colors"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      {/* Title */}
      {title && (
        <h1 className="text-[16px] font-semibold text-neutral-900 truncate">{title}</h1>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Actions (e.g. Create Task button) */}
      {actions}

      {/* User avatar (desktop) */}
      {user && (
        <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-neutral-100">
          <Avatar name={user.name} size="sm" />
          <span className="text-[13px] font-medium text-neutral-700 hidden md:block">{user.name}</span>
        </div>
      )}
    </header>
  );
}
