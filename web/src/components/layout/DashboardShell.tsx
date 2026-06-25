'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { cn } from '@/lib/utils';

interface DashboardShellProps {
  children: React.ReactNode;
  topBarTitle?: string;
  topBarActions?: React.ReactNode;
}

export function DashboardShell({ children, topBarTitle, topBarActions }: DashboardShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [topBarTitle]);

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-50">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex shrink-0">
        <Sidebar />
      </div>

      {/* Mobile drawer backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden animate-fade-in"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <div
        className={cn(
          'fixed left-0 top-0 bottom-0 z-50 lg:hidden transition-transform duration-250 ease-out',
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="relative h-full">
          <Sidebar onClose={() => setDrawerOpen(false)} />
          <button
            onClick={() => setDrawerOpen(false)}
            className="absolute top-4 -right-10 bg-white rounded-full p-1.5 shadow-md text-neutral-500"
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar
          onMenuClick={() => setDrawerOpen(true)}
          title={topBarTitle}
          actions={topBarActions}
        />
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
