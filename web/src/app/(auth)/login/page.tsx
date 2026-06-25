'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Layers, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { extractApiError } from '@/lib/utils';
import type { Metadata } from 'next';

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  remember: z.boolean().default(false),
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { remember: false } });

  const onSubmit = async ({ email, password, remember }: FormData) => {
    setApiError('');
    try {
      await login(email, password, remember);
      router.replace(params.get('from') ?? '/projects');
    } catch (err) {
      setApiError(extractApiError(err));
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* ── Left panel — branding ─────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-[480px] xl:w-[560px] flex-col relative overflow-hidden bg-gradient-to-br from-primary to-primary-dark shrink-0">
        {/* Decorative circles */}
        <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full bg-white/5" />
        <div className="absolute top-40 -right-16 w-60 h-60 rounded-full bg-white/5" />
        <div className="absolute -bottom-10 left-20 w-52 h-52 rounded-full bg-white/5" />

        <div className="relative z-10 flex flex-col h-full p-12">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center border border-white/30">
              <Layers size={20} className="text-white" />
            </div>
            <span className="text-[22px] font-bold text-white tracking-tight">TeamSync</span>
          </div>

          {/* Headline */}
          <div className="mt-auto mb-auto pt-16">
            <h1 className="text-[40px] font-bold text-white leading-tight tracking-tight mb-4">
              Plan, track,<br />and ship together.
            </h1>
            <p className="text-white/70 text-[16px] leading-relaxed max-w-sm">
              A lightweight project & task tracking platform built for modern teams.
            </p>
          </div>

          {/* Feature list */}
          <ul className="space-y-3 mt-auto">
            {[
              'Real-time task management',
              'Role-based project access',
              'Comment threads on every task',
            ].map((feat) => (
              <li key={feat} className="flex items-center gap-3 text-white/80 text-[14px]">
                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] shrink-0">✓</span>
                {feat}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Right panel — form ───────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-neutral-50">
        <div className="w-full max-w-[400px]">
          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Layers size={16} className="text-white" />
            </div>
            <span className="text-[18px] font-bold text-neutral-900">TeamSync</span>
          </div>

          <h2 className="text-[28px] font-bold text-neutral-900 tracking-tight mb-1">Welcome back</h2>
          <p className="text-[15px] text-neutral-500 mb-8">Sign in to your account to continue</p>

          {/* API error */}
          {apiError && (
            <div className="mb-5 flex items-start gap-2 bg-danger-light border border-danger-mid rounded-lg px-3 py-2.5">
              <span className="text-danger text-[13px]">⚠</span>
              <p className="text-[13px] text-danger">{apiError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Email address"
              type="email"
              placeholder="you@company.com"
              leftIcon={<Mail size={16} />}
              autoComplete="email"
              autoFocus
              error={errors.email?.message}
              {...register('email')}
              fullWidth
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              leftIcon={<Lock size={16} />}
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
              fullWidth
            />

            {/* Remember me */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="remember"
                className="w-4 h-4 rounded border-neutral-300 text-primary accent-primary"
                {...register('remember')}
              />
              <label htmlFor="remember" className="text-[14px] text-neutral-600 cursor-pointer select-none">
                Remember me for 7 days
              </label>
            </div>

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={isSubmitting}
              rightIcon={<ArrowRight size={16} />}
              className="mt-2"
            >
              Sign In
            </Button>
          </form>

          <p className="mt-6 text-center text-[14px] text-neutral-500">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="text-primary font-medium hover:underline">
              Create one
            </Link>
          </p>

          {/* Demo credentials */}
          <div className="mt-8 p-4 rounded-xl bg-white border border-neutral-200 space-y-1.5">
            <p className="text-[12px] font-semibold text-neutral-500 uppercase tracking-wide">Demo credentials</p>
            {[
              ['admin@teamsync.dev', 'ADMIN'],
              ['manager@teamsync.dev', 'MANAGER'],
              ['alice@teamsync.dev', 'MEMBER'],
            ].map(([email, role]) => (
              <p key={email} className="text-[12px] text-neutral-600 font-mono">
                {email} <span className="text-neutral-400">/ Password1!</span>
                <span className="ml-2 text-[10px] bg-neutral-100 text-neutral-500 px-1.5 py-0.5 rounded font-sans">{role}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
