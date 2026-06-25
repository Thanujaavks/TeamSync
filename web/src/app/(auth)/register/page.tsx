'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Layers, User, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { extractApiError } from '@/lib/utils';

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});
type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register: authRegister } = useAuth();
  const router = useRouter();
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async ({ name, email, password }: FormData) => {
    setApiError('');
    try {
      await authRegister(name, email, password);
      router.replace('/projects');
    } catch (err) {
      setApiError(extractApiError(err));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-6">
      <div className="w-full max-w-[420px]">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Layers size={16} className="text-white" />
          </div>
          <span className="text-[18px] font-bold text-neutral-900">TeamSync</span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 shadow-card p-8">
          <h2 className="text-[26px] font-bold text-neutral-900 tracking-tight mb-1">Create account</h2>
          <p className="text-[14px] text-neutral-500 mb-6">Join your team on TeamSync</p>

          {apiError && (
            <div className="mb-5 flex items-start gap-2 bg-danger-light border border-danger-mid rounded-lg px-3 py-2.5">
              <p className="text-[13px] text-danger">{apiError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Full name"
              placeholder="Alice Chen"
              leftIcon={<User size={16} />}
              autoComplete="name"
              autoFocus
              error={errors.name?.message}
              {...register('name')}
              fullWidth
            />
            <Input
              label="Email address"
              type="email"
              placeholder="alice@company.com"
              leftIcon={<Mail size={16} />}
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
              fullWidth
            />
            <Input
              label="Password"
              type="password"
              placeholder="At least 6 characters"
              leftIcon={<Lock size={16} />}
              autoComplete="new-password"
              error={errors.password?.message}
              {...register('password')}
              fullWidth
            />
            <Input
              label="Confirm password"
              type="password"
              placeholder="Repeat password"
              leftIcon={<Lock size={16} />}
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
              fullWidth
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={isSubmitting}
              rightIcon={<ArrowRight size={16} />}
              className="mt-2"
            >
              Create Account
            </Button>
          </form>

          <p className="mt-5 text-center text-[14px] text-neutral-500">
            Already have an account?{' '}
            <Link href="/login" className="text-primary font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
