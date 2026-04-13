import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';

import { useFinance } from '@/app/finance-provider';
import { Field, Input } from '@/features/common/field';
import { profileSchema, unlockSchema, type ProfileFormInput, type UnlockFormInput } from '@/domain/forms';

export function AuthGate({ children }: { children: ReactNode }) {
  const { stage, createProfile, login, unlock, busy, error, snapshot } = useFinance();
  const [mode, setMode] = useState<'create' | 'login'>('create');
  
  const setupForm = useForm<ProfileFormInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      defaultCurrency: 'INR',
    },
  });

  const loginForm = useForm<Pick<ProfileFormInput, 'email' | 'password'>>({
    defaultValues: {
      email: '',
      password: '',
    },
  });
  
  const unlockForm = useForm<UnlockFormInput>({
    resolver: zodResolver(unlockSchema),
    defaultValues: {
      password: '',
    },
  });

  // CRITICAL FIX: If the vault is open and ready, show the actual app!
  if (stage === 'ready') {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-surface px-4 pb-10 pt-safe-top text-on-surface sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="overflow-hidden rounded-[2.2rem] bg-gradient-to-br from-primary via-primary-container to-[#08173e] p-8 text-on-primary shadow-[0_30px_70px_rgba(0,64,161,0.35)]">
            <div className="flex items-center gap-2 text-primary-fixed">
              <Sparkles size={18} />
              <span className="text-xs font-bold uppercase tracking-[0.18em]">Local-first sanctuary</span>
            </div>
            <h1 className="mt-5 max-w-lg font-headline text-4xl font-extrabold leading-tight tracking-[-0.03em]">
              Premium personal finance, rebuilt for offline confidence.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-primary-fixed">
              Your financial sanctuary is secured on-device with SQLite and synced to your private cloud backup.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <FeaturePill title="Accounts" body="Unlimited bank, savings, and cash tracking." />
              <FeaturePill title="Cards" body="Manage multiple credit cards and due dates." />
              <FeaturePill title="Privacy" body="Data stays in your hand, always." />
            </div>
          </section>

          <section className="rounded-[2.2rem] bg-surface-container-lowest p-6 shadow-[0_30px_60px_rgba(15,32,77,0.12)]">
            {stage === 'setup' ? (
              <>
                <div className="mb-5">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Vault access</p>
                  <h2 className="mt-2 font-headline text-2xl font-extrabold text-on-surface">
                    {mode === 'create' ? 'Set up your local profile' : 'Login to Sync'}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-on-surface-variant">
                    {mode === 'create' 
                      ? 'Create a device password to encrypt your local SQLite database.' 
                      : 'Restore your sanctuary and data from cloud backup.'}
                  </p>
                </div>

                <div className="mb-6 flex rounded-2xl bg-surface-container-low p-1">
                  <button
                    onClick={() => setMode('create')}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${mode === 'create' ? 'bg-primary text-on-primary shadow-md' : 'text-on-surface-variant'}`}
                  >
                    New User
                  </button>
                  <button
                    onClick={() => setMode('login')}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${mode === 'login' ? 'bg-primary text-on-primary shadow-md' : 'text-on-surface-variant'}`}
                  >
                    Returning User
                  </button>
                </div>

                {mode === 'create' ? (
                  <form
                    className="space-y-4"
                    onSubmit={setupForm.handleSubmit(async (values) => {
                      await createProfile(values);
                    })}
                  >
                    <Field label="Full name" error={setupForm.formState.errors.name?.message}>
                      <Input placeholder="Mouli" {...setupForm.register('name')} />
                    </Field>
                    <Field label="Email" error={setupForm.formState.errors.email?.message}>
                      <Input placeholder="mouli@example.com" type="email" {...setupForm.register('email')} />
                    </Field>
                    <Field label="Password" error={setupForm.formState.errors.password?.message}>
                      <Input placeholder="Create a device password" type="password" {...setupForm.register('password')} />
                    </Field>
                    {error ? <div className="rounded-2xl bg-error-container px-4 py-3 text-sm text-on-error-container">{error}</div> : null}
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full rounded-full bg-primary py-4 font-semibold text-on-primary shadow-lg shadow-primary/25 transition hover:bg-primary/90 disabled:opacity-60"
                    >
                      {busy ? 'Creating sanctuary...' : 'Create local profile'}
                    </button>
                  </form>
                ) : (
                  <form
                    className="space-y-4"
                    onSubmit={loginForm.handleSubmit(async (values) => {
                      await login(values.email, values.password);
                    })}
                  >
                    <Field label="Email Address">
                      <Input placeholder="mouli@example.com" type="email" {...loginForm.register('email')} />
                    </Field>
                    <Field label="Password">
                      <Input placeholder="Enter your password" type="password" {...loginForm.register('password')} />
                    </Field>
                    {error ? <div className="rounded-2xl bg-error-container px-4 py-3 text-sm text-on-error-container">{error}</div> : null}
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full rounded-full bg-primary py-4 font-semibold text-on-primary shadow-lg shadow-primary/25 transition hover:bg-primary/90 disabled:opacity-60"
                    >
                      {busy ? 'Restoring data...' : 'Login & Sync'}
                    </button>
                  </form>
                )}
              </>
            ) : (
              <>
                <div className="mb-5">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Unlock sanctuary</p>
                  <h2 className="mt-2 font-headline text-2xl font-extrabold text-on-surface">Welcome back, {snapshot.profile?.name ?? 'Mouli'}</h2>
                  <p className="mt-2 text-sm leading-6 text-on-surface-variant">
                    Enter your local device password to open the vault.
                  </p>
                </div>

                <form
                  className="space-y-4"
                  onSubmit={unlockForm.handleSubmit(async (values) => {
                    await unlock(values.password);
                  })}
                >
                  <Field label="Local password" error={unlockForm.formState.errors.password?.message}>
                    <Input placeholder="Enter your password" type="password" {...unlockForm.register('password')} />
                  </Field>
                  <div className="grid gap-3 rounded-[1.5rem] bg-surface-container-low p-4 text-sm text-on-surface-variant">
                    <UnlockHint icon={<ShieldCheck size={16} />} text="Password is verified on-device using PBKDF2." />
                    <UnlockHint icon={<LockKeyhole size={16} />} text="Your vault stays locked until you provide the key." />
                  </div>
                  {error ? <div className="rounded-2xl bg-error-container px-4 py-3 text-sm text-on-error-container">{error}</div> : null}
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-full bg-primary py-4 font-semibold text-on-primary shadow-lg shadow-primary/25 transition hover:bg-primary/90 disabled:opacity-60"
                  >
                    {busy ? 'Unlocking vault...' : 'Unlock sanctuary'}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function FeaturePill({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[1.5rem] bg-white/10 p-4 backdrop-blur-sm">
      <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-fixed">{title}</p>
      <p className="mt-2 text-sm leading-6 text-primary-fixed">{body}</p>
    </div>
  );
}

function UnlockHint({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="rounded-full bg-surface-container-high p-2 text-primary">{icon}</div>
      <p>{text}</p>
    </div>
  );
}
