import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, User, Mail, Landmark, CreditCard, WalletCards, Check, Trash2, LogOut } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { useFinance } from '@/app/finance-provider';
import { profileSchema, type ProfileFormInput } from '@/domain/forms';
import { doodleAvatars } from '@/domain/constants';
import { Field, Input } from '@/features/common/field';
import { Modal } from '@/features/common/modal';
import { StatCard } from '@/features/common/stat-card';
import { formatCurrencyFromMinor } from '@/shared/utils/format';

export function ProfileScreen() {
  const { snapshot, summary, updateProfile, busy } = useFinance();
  const [isEditing, setIsEditing] = useState(false);

  const form = useForm<ProfileFormInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: snapshot.profile?.name ?? '',
      email: snapshot.profile?.email ?? '',
      password: '******',
      defaultCurrency: 'INR',
    },
  });

  const [selectedAvatar, setSelectedAvatar] = useState(snapshot.profile?.avatarUrl || doodleAvatars[0]);

  useEffect(() => {
    if (isEditing) {
      form.reset({
        name: snapshot.profile?.name ?? '',
        email: snapshot.profile?.email ?? '',
        password: '******',
        defaultCurrency: 'INR',
      });
      setSelectedAvatar(snapshot.profile?.avatarUrl || doodleAvatars[0]);
    }
  }, [form, isEditing, snapshot.profile]);

  return (
    <div className="space-y-6 pb-10">
      <section className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-primary via-primary-container to-[#0c1738] p-8 text-on-primary shadow-[0_30px_70px_rgba(0,64,161,0.3)]">
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-fixed/80">User Identity</p>
            <button 
              onClick={() => setIsEditing(true)}
              className="rounded-full bg-white/10 p-3 backdrop-blur-md transition hover:bg-white/20 border border-white/10 shadow-lg"
            >
              <Pencil size={18} />
            </button>
          </div>
          
          <div className="mt-6 flex items-center gap-6">
            <div className="relative group">
              <div className="h-24 w-24 overflow-hidden rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl transition-transform group-hover:scale-105">
                <img 
                  src={snapshot.profile?.avatarUrl || doodleAvatars[0]} 
                  alt="Avatar" 
                  className="h-full w-full object-cover p-1"
                />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="font-headline text-3xl font-extrabold tracking-tight">{snapshot.profile?.name || 'Local User'}</h2>
              </div>
              <p className="mt-1 flex items-center gap-2 text-sm font-medium text-primary-fixed/70">
                <Mail size={14} />
                {snapshot.profile?.email || 'offline@sanctuary.local'}
              </p>
            </div>
          </div>
        </div>
        
        {/* Background decorative elements */}
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-secondary/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 h-60 w-60 rounded-full bg-primary/20 blur-3xl" />
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard 
          label="Liquid Assets" 
          value={formatCurrencyFromMinor(summary.assetsMinor)} 
          icon={<Landmark size={18} className="text-primary" />} 
        />
        <StatCard 
          label="Credit Usage" 
          value={formatCurrencyFromMinor(summary.creditMinor)} 
          icon={<CreditCard size={18} className="text-error" />} 
        />
        <StatCard 
          label="P2P Debt" 
          value={formatCurrencyFromMinor(summary.debtMinor)} 
          icon={<WalletCards size={18} className="text-warning" />} 
        />
      </div>

      <section className="rounded-[2rem] bg-surface-container-low p-6">
        <h3 className="font-headline text-xl font-extrabold text-on-surface">Data Vault</h3>
        <p className="mt-2 text-sm leading-6 text-on-surface-variant">
          Your financial sanctuary is locked locally on this device. All data is stored in an encrypted SQLite database and never leaves your hand.
        </p>
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between rounded-2xl bg-surface-container-lowest p-4 border border-outline/5">
            <span className="text-sm font-bold text-on-surface-variant uppercase tracking-wider">Default Currency</span>
            <span className="text-sm font-black text-primary">INR (₹)</span>
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-surface-container-lowest p-4 border border-outline/5">
            <span className="text-sm font-bold text-on-surface-variant uppercase tracking-wider">Encryption</span>
            <span className="text-sm font-black text-secondary uppercase">AES-256</span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <button
          onClick={() => {
            if (window.confirm('Lock session and logout?')) {
              useFinance().lock();
            }
          }}
          className="flex items-center justify-center gap-3 rounded-[2rem] bg-surface-container-high py-5 text-sm font-bold text-on-surface-variant transition hover:bg-surface-container-highest"
        >
          <LogOut size={20} />
          <span>Logout Session</span>
        </button>
        <button
          onClick={() => {
            if (window.confirm('CRITICAL: This will PERMANENTLY delete ALL your data. Are you sure?')) {
              useFinance().flushData();
            }
          }}
          className="flex items-center justify-center gap-3 rounded-[2rem] bg-error-container py-5 text-sm font-bold text-on-error-container transition hover:bg-error hover:text-on-error"
        >
          <Trash2 size={20} />
          <span>Flush All Data</span>
        </button>
      </section>

      <Modal 
        open={isEditing} 
        onClose={() => setIsEditing(false)} 
        title="Edit Identity"
        description="Change your display name, email, and pick a sanctuary avatar."
      >
        <form
          className="space-y-6"
          onSubmit={form.handleSubmit(async (values) => {
            await updateProfile({
              name: values.name,
              email: values.email,
              avatarUrl: selectedAvatar,
              defaultCurrency: 'INR',
            });
            setIsEditing(false);
          })}
        >
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-outline text-center">Pick your avatar</p>
            <div className="flex justify-center gap-4">
              {doodleAvatars.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setSelectedAvatar(url)}
                  className={`relative h-16 w-16 rounded-2xl overflow-hidden border-2 transition-all ${
                    selectedAvatar === url ? 'border-primary scale-110 shadow-lg' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt="Avatar option" className="h-full w-full object-cover bg-surface-container-low" />
                  {selectedAvatar === url && (
                    <div className="absolute inset-0 flex items-center justify-center bg-primary/20">
                      <Check className="text-primary" size={24} strokeWidth={4} />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <Field label="Display Name" error={form.formState.errors.name?.message}>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-outline" size={18} />
              <Input className="pl-12" placeholder="Mouli" {...form.register('name')} />
            </div>
          </Field>
          
          <Field label="Email Address" error={form.formState.errors.email?.message}>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-outline" size={18} />
              <Input className="pl-12" placeholder="mouli@example.com" type="email" {...form.register('email')} />
            </div>
          </Field>

          <button 
            type="submit" 
            disabled={busy} 
            className="w-full rounded-full bg-primary py-4 font-semibold text-on-primary shadow-lg shadow-primary/25 disabled:opacity-60 transition hover:bg-primary/90"
          >
            {busy ? 'Updating...' : 'Update Identity'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
