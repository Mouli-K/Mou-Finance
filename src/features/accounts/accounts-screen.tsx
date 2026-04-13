import { useEffect, useMemo, useState, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreditCardIcon, Landmark, Plus, WalletCards, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { useFinance } from '@/app/finance-provider';
import {
  accountSchema,
  creditCardSchema,
  debtSchema,
  type AccountFormInput,
  type AccountFormValues,
  type CreditCardFormInput,
  type CreditCardFormValues,
  type DebtFormInput,
  type DebtFormValues,
} from '@/domain/forms';
import type { Account, CreditCard, DebtPlan } from '@/domain/models';
import { EmptyState } from '@/features/common/empty-state';
import { Field, Input, Select, Textarea } from '@/features/common/field';
import { Modal } from '@/features/common/modal';
import { SegmentedControl } from '@/features/common/segmented-control';
import { StatCard } from '@/features/common/stat-card';
import { accountTypeLabels } from '@/domain/constants';
import { formatCurrencyFromMinor, formatDate, formatPercent, toMajorUnits, toMinorUnits } from '@/shared/utils/format';

type Segment = 'accounts' | 'cards' | 'debts';

export function AccountsScreen() {
  const { snapshot, summary } = useFinance();
  const [segment, setSegment] = useState<Segment>('accounts');

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] bg-gradient-to-br from-primary via-primary-container to-[#0c1738] p-6 text-on-primary shadow-[0_20px_50px_rgba(0,64,161,0.3)]">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-fixed">Portfolio overview</p>
        <h2 className="mt-3 max-w-xl font-headline text-3xl font-extrabold tracking-tight">
          {formatCurrencyFromMinor(summary.assetsMinor)} total amount across your accounts.
        </h2>
        
        <div className="mt-8 space-y-6">
          <div>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-primary-fixed/60">Balance Breakdown</p>
            <div className="flex flex-wrap gap-3">
              {snapshot.accounts.filter(a => a.status === 'active').map(account => (
                <div key={account.id} className="rounded-2xl bg-white/10 p-4 backdrop-blur-md border border-white/5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-primary-fixed/80">{account.name}</p>
                  <p className="mt-1 font-headline text-xl font-extrabold">{formatCurrencyFromMinor(account.balanceMinor)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <StatCard label="Credit used" value={formatCurrencyFromMinor(summary.creditMinor)} icon={<CreditCardIcon size={18} />} />
            <StatCard label="Active debt" value={formatCurrencyFromMinor(summary.debtMinor)} icon={<WalletCards size={18} />} />
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl
          value={segment}
          onChange={setSegment}
          options={[
            { value: 'accounts', label: `Accounts (${snapshot.accounts.length})` },
            { value: 'cards', label: `Credit Cards (${snapshot.creditCards.length})` },
            { value: 'debts', label: `Debt (${snapshot.debts.length})` },
          ]}
        />
      </div>

      {segment === 'accounts' ? <AccountsPanel accounts={snapshot.accounts} /> : null}
      {segment === 'cards' ? <CreditCardsPanel creditCards={snapshot.creditCards} /> : null}
      {segment === 'debts' ? <DebtsPanel debts={snapshot.debts} /> : null}
    </div>
  );
}

function AccountsPanel({ accounts }: { accounts: Account[] }) {
  const { saveAccount, busy } = useFinance();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const form = useForm<AccountFormInput, undefined, AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: '',
      type: 'bank',
      institution: '',
      balanceMajor: 0,
      status: 'active',
      notes: '',
    },
  });

  const lastInitKey = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      lastInitKey.current = null;
      return;
    }

    const currentKey = editing ? editing.id : 'new';
    if (lastInitKey.current === currentKey) return;
    lastInitKey.current = currentKey;

    form.reset(
      editing
        ? {
            name: editing.name,
            type: editing.type,
            institution: editing.institution,
            balanceMajor: toMajorUnits(editing.balanceMinor),
            status: editing.status,
            notes: editing.notes,
          }
        : {
            name: '',
            type: 'bank',
            institution: '',
            balanceMajor: 0,
            status: 'active',
            notes: '',
          },
    );
  }, [editing, form, open]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (isSubmittingRef.current || busy) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      await saveAccount(
        {
          name: values.name,
          type: values.type,
          institution: values.institution,
          balanceMinor: toMinorUnits(values.balanceMajor),
          status: values.status,
          notes: values.notes,
        },
        editing?.id,
      );
      setOpen(false);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  });

  return (
    <>
      <ListHeader
        title="Account sanctuary"
        description="Create and manage multiple accounts without any hard-coded limit."
        buttonLabel="Add account"
        onClick={() => {
          setEditing(null);
          setOpen(true);
        }}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {accounts.length === 0 ? (
          <EmptyState
            title="No accounts yet"
            description="Add your first bank, wallet, or savings account to begin local tracking."
            action={
              <button type="button" className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-on-primary" onClick={() => setOpen(true)}>
                Add account
              </button>
            }
          />
        ) : (
          accounts.map((account) => (
            <button
              key={account.id}
              type="button"
              className="rounded-[1.8rem] bg-surface-container-lowest p-5 text-left shadow-[0_20px_50px_rgba(15,32,77,0.08)] transition hover:-translate-y-0.5"
              onClick={() => {
                setEditing(account);
                setOpen(true);
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-outline">{accountTypeLabels[account.type]}</p>
                  <h3 className="mt-2 font-headline text-xl font-extrabold text-on-surface">{account.name}</h3>
                  <p className="mt-1 text-sm text-on-surface-variant">{account.institution}</p>
                </div>
                <div className="rounded-2xl bg-primary-fixed px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-on-primary-fixed">
                  {account.status}
                </div>
              </div>
              <p className="mt-6 font-headline text-3xl font-extrabold tracking-tight text-on-surface">{formatCurrencyFromMinor(account.balanceMinor)}</p>
              <p className="mt-3 text-sm leading-6 text-on-surface-variant">{account.notes || 'Tap to edit this account.'}</p>
            </button>
          ))
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit account' : 'Add account'}>
        <form className="space-y-4" onSubmit={onSubmit}>
          <Field label="Account name" error={form.formState.errors.name?.message}>
            <Input placeholder="Axis Salary" {...form.register('name')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" error={form.formState.errors.type?.message}>
              <Select {...form.register('type')}>
                <option value="bank">Bank</option>
                <option value="cash">Cash</option>
                <option value="wallet">Wallet</option>
                <option value="savings">Savings</option>
                <option value="investment">Investment</option>
              </Select>
            </Field>
            <Field label="Opening balance" error={form.formState.errors.balanceMajor?.message}>
              <Input type="number" step="0.01" {...form.register('balanceMajor')} />
            </Field>
          </div>
          <Field label="Institution" error={form.formState.errors.institution?.message}>
            <Input placeholder="Axis Bank" {...form.register('institution')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Status" error={form.formState.errors.status?.message}>
              <Select {...form.register('status')}>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>
            <Field label="Notes" hint="Optional">
              <Input placeholder="Emergency reserve" {...form.register('notes')} />
            </Field>
          </div>
          <button type="submit" disabled={isSubmitting || busy} className="w-full rounded-full bg-primary py-4 font-semibold text-on-primary disabled:opacity-60">
            {isSubmitting || busy ? 'Saving...' : editing ? 'Save account' : 'Create account'}
          </button>
        </form>
      </Modal>
    </>
  );
}

function CreditCardsPanel({ creditCards }: { creditCards: CreditCard[] }) {
  const { saveCreditCard, busy } = useFinance();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CreditCard | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const form = useForm<CreditCardFormInput, undefined, CreditCardFormValues>({
    resolver: zodResolver(creditCardSchema),
    defaultValues: {
      issuer: '',
      nickname: '',
      lastFour: '',
      limitMajor: 0,
      balanceMajor: 0,
      apr: 0,
      minimumDueMajor: 0,
      dueDay: 1,
      status: 'active',
      notes: '',
    },
  });

  const lastInitKey = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      lastInitKey.current = null;
      return;
    }

    const currentKey = editing ? editing.id : 'new';
    if (lastInitKey.current === currentKey) return;
    lastInitKey.current = currentKey;

    form.reset(
      editing
        ? {
            issuer: editing.issuer,
            nickname: editing.nickname,
            lastFour: editing.lastFour,
            limitMajor: toMajorUnits(editing.limitMinor),
            balanceMajor: toMajorUnits(editing.balanceMinor),
            apr: editing.apr,
            minimumDueMajor: toMajorUnits(editing.minimumDueMinor),
            dueDay: editing.dueDay,
            status: editing.status,
            notes: editing.notes,
          }
        : {
            issuer: '',
            nickname: '',
            lastFour: '',
            limitMajor: 0,
            balanceMajor: 0,
            apr: 0,
            minimumDueMajor: 0,
            dueDay: 1,
            status: 'active',
            notes: '',
          },
    );
  }, [editing, form, open]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (isSubmittingRef.current || busy) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      await saveCreditCard(
        {
          issuer: values.issuer,
          nickname: values.nickname,
          lastFour: values.lastFour,
          limitMinor: toMinorUnits(values.limitMajor),
          balanceMinor: toMinorUnits(values.balanceMajor),
          apr: values.apr,
          minimumDueMinor: toMinorUnits(values.minimumDueMajor),
          dueDay: values.dueDay,
          status: values.status,
          notes: values.notes,
        },
        editing?.id,
      );
      setOpen(false);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  });

  return (
    <>
      <ListHeader
        title="Credit card deck"
        description="Track multiple cards, due dates, balances, and minimum dues with a premium compact view."
        buttonLabel="Add card"
        onClick={() => {
          setEditing(null);
          setOpen(true);
        }}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {creditCards.length === 0 ? (
          <EmptyState
            title="No credit cards yet"
            description="Add as many cards as you need. Each one keeps its own limit, current balance, and due day."
          />
        ) : (
          creditCards.map((card) => {
            const utilization = card.limitMinor > 0 ? (card.balanceMinor / card.limitMinor) * 100 : 0;
            return (
              <button
                key={card.id}
                type="button"
                className="rounded-[1.8rem] bg-surface-container-lowest p-5 text-left shadow-[0_20px_50px_rgba(15,32,77,0.08)] transition hover:-translate-y-0.5"
                onClick={() => {
                  setEditing(card);
                  setOpen(true);
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-outline">{card.issuer}</p>
                    <h3 className="mt-2 font-headline text-xl font-extrabold text-on-surface">{card.nickname}</h3>
                    <p className="mt-1 text-sm text-on-surface-variant">•••• {card.lastFour}</p>
                  </div>
                  <div className="rounded-2xl bg-error-container px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-on-error-container">
                    Due {card.dueDay}
                  </div>
                </div>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <StatCard label="Balance" value={formatCurrencyFromMinor(card.balanceMinor)} />
                  <StatCard label="Limit" value={formatCurrencyFromMinor(card.limitMinor)} hint={`APR ${formatPercent(card.apr)}`} />
                </div>
                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between text-xs text-on-surface-variant">
                    <span>Utilization</span>
                    <span>{utilization.toFixed(1)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container">
                    <div className="h-2 rounded-full bg-error" style={{ width: `${Math.min(utilization, 100)}%` }} />
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit credit card' : 'Add credit card'}>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Issuer" error={form.formState.errors.issuer?.message}>
              <Input placeholder="HDFC Bank" {...form.register('issuer')} />
            </Field>
            <Field label="Nickname" error={form.formState.errors.nickname?.message}>
              <Input placeholder="Regalia Gold" {...form.register('nickname')} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Last four" error={form.formState.errors.lastFour?.message}>
              <Input placeholder="1842" maxLength={4} {...form.register('lastFour')} />
            </Field>
            <Field label="Due day" error={form.formState.errors.dueDay?.message}>
              <Input type="number" min={1} max={31} {...form.register('dueDay')} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Credit limit" error={form.formState.errors.limitMajor?.message}>
              <Input type="number" step="0.01" {...form.register('limitMajor')} />
            </Field>
            <Field label="Current balance" error={form.formState.errors.balanceMajor?.message}>
              <Input type="number" step="0.01" {...form.register('balanceMajor')} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="APR %" error={form.formState.errors.apr?.message}>
              <Input type="number" step="0.1" {...form.register('apr')} />
            </Field>
            <Field label="Minimum due" error={form.formState.errors.minimumDueMajor?.message}>
              <Input type="number" step="0.01" {...form.register('minimumDueMajor')} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Status" error={form.formState.errors.status?.message}>
              <Select {...form.register('status')}>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>
            <Field label="Notes">
              <Input placeholder="Travel and lounge card" {...form.register('notes')} />
            </Field>
          </div>
          <button type="submit" disabled={isSubmitting || busy} className="w-full rounded-full bg-primary py-4 font-semibold text-on-primary disabled:opacity-60">
            {isSubmitting || busy ? 'Saving...' : editing ? 'Save card' : 'Create card'}
          </button>
        </form>
      </Modal>
    </>
  );
}

function DebtsPanel({ debts }: { debts: DebtPlan[] }) {
  const { snapshot, saveDebt, settleDebt, busy } = useFinance();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'add' | 'settle'>('add');
  const [selectedDebt, setSelectedDebt] = useState<DebtPlan | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  
  const [formData, setFormData] = useState({
    counterparty: '',
    type: 'receivable' as 'payable' | 'receivable',
    amountMajor: 0,
    bankAccountId: '',
    date: new Date().toISOString().slice(0, 10)
  });

  const [settleData, setSettleData] = useState({
    amountMajor: 0,
    bankAccountId: ''
  });

  const activeAccounts = snapshot.accounts.filter(a => a.status === 'active');

  const handleAdd = async () => {
    if (isSubmittingRef.current || busy) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      await saveDebt({
        counterparty: formData.counterparty,
        debtType: formData.type,
        amountMinor: toMinorUnits(formData.amountMajor),
        outstandingMinor: toMinorUnits(formData.amountMajor),
        nextDueOn: new Date(formData.date).toISOString(),
        status: 'active',
        notes: '',
        paymentFrequency: 'monthly'
      }, formData.bankAccountId);
      setOpen(false);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSettle = async () => {
    if (isSubmittingRef.current || busy) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      if (selectedDebt) {
        await settleDebt(selectedDebt.id, toMinorUnits(settleData.amountMajor), settleData.bankAccountId);
      }
      setOpen(false);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const receivables = (debts || []).filter(d => d.debtType === 'receivable' && d.status !== 'closed');
  const payables = (debts || []).filter(d => d.debtType === 'payable' && d.status !== 'closed');
  
  const receivableTotal = receivables.reduce((sum, d) => sum + (d.outstandingMinor || 0), 0);
  const payableTotal = payables.reduce((sum, d) => sum + (d.outstandingMinor || 0), 0);

  return (
    <>
      <div className="space-y-8">
        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h3 className="font-headline text-xl font-extrabold text-[#16a34a]">Lent to Them</h3>
              <p className="text-sm text-on-surface-variant">They owe you: {formatCurrencyFromMinor(receivableTotal)}</p>
            </div>
            <button 
              onClick={() => { 
                setMode('add');
                setFormData(d => ({ ...d, type: 'receivable', bankAccountId: activeAccounts[0]?.id ?? '' }));
                setOpen(true); 
              }} 
              className="rounded-full bg-[#16a34a]/10 px-4 py-2 text-xs font-bold text-[#16a34a] uppercase tracking-widest"
            >
              Lend Money
            </button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {receivables.length === 0 ? <p className="text-sm text-outline italic">No active loans.</p> : 
              receivables.map(debt => (
                <DebtCard 
                  key={debt.id} 
                  debt={debt} 
                  onClick={() => {
                    setSelectedDebt(debt);
                    setMode('settle');
                    setSettleData({ amountMajor: toMajorUnits(debt.outstandingMinor), bankAccountId: activeAccounts[0]?.id ?? '' });
                    setOpen(true);
                  }} 
                />
              ))
            }
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h3 className="font-headline text-xl font-extrabold text-[#dc2626]">Borrowed from Them</h3>
              <p className="text-sm text-on-surface-variant">You owe them: {formatCurrencyFromMinor(payableTotal)}</p>
            </div>
            <button 
              onClick={() => { 
                setMode('add');
                setFormData(d => ({ ...d, type: 'payable', bankAccountId: activeAccounts[0]?.id ?? '' }));
                setOpen(true); 
              }} 
              className="rounded-full bg-[#dc2626]/10 px-4 py-2 text-xs font-bold text-[#dc2626] uppercase tracking-widest"
            >
              Borrow Money
            </button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {payables.length === 0 ? <p className="text-sm text-outline italic">No active debts.</p> : 
              payables.map(debt => (
                <DebtCard 
                  key={debt.id} 
                  debt={debt} 
                  onClick={() => {
                    setSelectedDebt(debt);
                    setMode('settle');
                    setSettleData({ amountMajor: toMajorUnits(debt.outstandingMinor), bankAccountId: activeAccounts[0]?.id ?? '' });
                    setOpen(true);
                  }} 
                />
              ))
            }
          </div>
        </section>
      </div>

      <Modal 
        open={open} 
        onClose={() => setOpen(false)} 
        title={mode === 'add' ? (formData.type === 'receivable' ? 'Lend Money' : 'Borrow Money') : `Settle: ${selectedDebt?.counterparty}`}
      >
        {mode === 'add' ? (
          <div className="space-y-4">
            <Field label="Who?">
              <Input placeholder="Name" value={formData.counterparty} onChange={e => setFormData(d => ({ ...d, counterparty: e.target.value }))} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Amount">
                <Input type="number" step="0.01" value={formData.amountMajor} onChange={e => setFormData(d => ({ ...d, amountMajor: parseFloat(e.target.value) }))} />
              </Field>
              <Field label="Date">
                <Input type="date" value={formData.date} onChange={e => setFormData(d => ({ ...d, date: e.target.value }))} />
              </Field>
            </div>
            <Field label={formData.type === 'receivable' ? "Give from (Bank Account)" : "Receive into (Bank Account)"}>
              <Select value={formData.bankAccountId} onChange={e => setFormData(d => ({ ...d, bankAccountId: e.target.value }))}>
                {activeAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
            <button 
              disabled={isSubmitting || busy}
              className="w-full rounded-full bg-primary py-4 font-semibold text-on-primary disabled:opacity-60"
              onClick={handleAdd}
            >
              {isSubmitting || busy ? 'Confirming...' : 'Confirm'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-on-surface-variant">
              Outstanding: {formatCurrencyFromMinor(selectedDebt?.outstandingMinor ?? 0)}
            </p>
            <Field label="Settlement Amount">
              <Input type="number" step="0.01" value={settleData.amountMajor} onChange={e => setSettleData(d => ({ ...d, amountMajor: parseFloat(e.target.value) }))} />
            </Field>
            <Field label={selectedDebt?.debtType === 'receivable' ? "Receive into" : "Pay from"}>
              <Select value={settleData.bankAccountId} onChange={e => setSettleData(d => ({ ...d, bankAccountId: e.target.value }))}>
                {activeAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
            <button 
              disabled={isSubmitting || busy}
              className="w-full rounded-full bg-primary py-4 font-semibold text-on-primary disabled:opacity-60"
              onClick={handleSettle}
            >
              {isSubmitting || busy ? 'Settling...' : 'Confirm Settlement'}
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}

function DebtCard({ debt, onClick }: { debt: DebtPlan; onClick: () => void }) {
  const isReceivable = debt.debtType === 'receivable';
  const color = isReceivable ? '#16a34a' : '#dc2626';
  
  return (
    <button
      type="button"
      className="rounded-[1.8rem] bg-surface-container-lowest p-5 text-left shadow-[0_20px_50px_rgba(15,32,77,0.08)] transition hover:-translate-y-0.5 border-l-4"
      style={{ borderLeftColor: color }}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`rounded-full p-2 ${isReceivable ? 'bg-[#16a34a]/10 text-[#16a34a]' : 'bg-[#dc2626]/10 text-[#dc2626]'}`}>
            {isReceivable ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
          </div>
          <div>
            <h3 className="font-headline text-lg font-extrabold text-on-surface">{debt.counterparty}</h3>
            <p className="text-xs text-on-surface-variant">{formatDate(debt.nextDueOn)}</p>
          </div>
        </div>
        <div 
          className="rounded-2xl px-3 py-1 text-[10px] font-bold uppercase tracking-widest"
          style={{ 
            backgroundColor: isReceivable ? 'rgba(22, 163, 74, 0.1)' : 'rgba(220, 38, 38, 0.1)',
            color: color
          }}
        >
          {isReceivable ? 'They owe you' : 'You owe'}
        </div>
      </div>
      <p className="mt-4 font-headline text-2xl font-extrabold text-on-surface">{formatCurrencyFromMinor(debt.outstandingMinor)}</p>
    </button>
  );
}

function ListHeader({ title, description, buttonLabel, onClick }: { title: string; description: string; buttonLabel: string; onClick: () => void }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 className="font-headline text-2xl font-extrabold text-on-surface">{title}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-on-surface-variant">{description}</p>
      </div>
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-on-primary shadow-lg shadow-primary/25"
        onClick={onClick}
      >
        <Plus size={16} />
        <span>{buttonLabel}</span>
      </button>
    </div>
  );
}
