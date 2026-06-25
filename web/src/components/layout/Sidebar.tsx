'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Layers, FolderKanban, ChevronRight, LogOut, Settings } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import { Project } from '@/types';
import { cn, getInitials, avatarColorClass } from '@/lib/utils';
import { Avatar } from '@/components/ui/Avatar';
import { ProjectCardSkeleton } from '@/components/ui/Skeleton';

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data } = await api.get<Project[]>('/projects');
      return data;
    },
    enabled: !!user,
  });

  const handleLogout = async () => {
    await logout();
  };

  return (
    <aside className="flex flex-col h-full bg-white border-r border-neutral-100 w-64">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-neutral-100">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <Layers size={16} className="text-white" />
        </div>
        <span className="text-[17px] font-bold text-neutral-900 tracking-tight">TeamSync</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        <p className="text-[11px] font-semibold text-neutral-400 uppercase tracking-widest px-2 mb-2">
          Projects
        </p>

        {isLoading ? (
          <div className="space-y-1">
            {[...Array(4)].map((_, i) => <ProjectCardSkeleton key={i} />)}
          </div>
        ) : !projects?.length ? (
          <p className="text-[13px] text-neutral-400 px-2 py-3">No projects yet.</p>
        ) : (
          <ul className="space-y-0.5">
            {projects.map((project) => {
              const isActive = pathname.startsWith(`/projects/${project.id}`);
              return (
                <li key={project.id}>
                  <Link
                    href={`/projects/${project.id}`}
                    onClick={onClose}
                    className={cn(
                      'flex items-center gap-3 px-2.5 py-2 rounded-lg text-[14px] transition-colors group',
                      isActive
                        ? 'bg-primary-light text-primary font-medium'
                        : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                    )}
                  >
                    <div
                      className={cn(
                        'w-7 h-7 rounded-md flex items-center justify-center shrink-0 text-[11px] font-bold',
                        isActive ? 'bg-primary text-white' : 'bg-neutral-100 text-neutral-500'
                      )}
                    >
                      {project.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate leading-tight">{project.name}</p>
                      {project._count !== undefined && (
                        <p className="text-[11px] text-neutral-400 leading-tight">
                          {project._count.tasks} task{project._count.tasks !== 1 ? 's' : ''}
                        </p>
                      )}
                    </div>
                    {isActive && <ChevronRight size={14} className="shrink-0 text-primary/60" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      {/* User footer */}
      {user && (
        <div className="border-t border-neutral-100 p-3">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <Avatar name={user.name} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-neutral-800 truncate">{user.name}</p>
              <p className="text-[11px] text-neutral-400 truncate">{user.role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-neutral-400 hover:text-danger transition-colors p-1 rounded"
              title="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
