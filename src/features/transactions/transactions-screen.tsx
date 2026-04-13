import { useDeferredValue, useEffect, useMemo, useState, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarRange, Filter, Plus, Search, Trash2, ChevronDown } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { useFinance } from '@/app/finance-provider';
import { transactionSchema, type TransactionFormInput, type TransactionFormValues } from '@/domain/forms';
import type { Transaction, TransactionFilter } from '@/domain/models';
import { EmptyState } from '@/features/common/empty-state';
import { Field, Input, Select, Textarea } from '@/features/common/field';
import { Modal } from '@/features/common/modal';
import { formatCurrencyFromMinor, formatDate, formatRelativeDate, toMajorUnits, toMinorUnits } from '@/shared/utils/format';

export function TransactionsScreen() {
  const { snapshot, saveTransaction, settleCreditCard, deleteTransaction, busy } = useFinance();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'transaction' | 'settle'>('transaction');
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [visibleCount, setVisibleCount] = useState(10);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [filters, setFilters] = useState<TransactionFilter>({
    search: '',
    accountId: '',
    categoryId: '',
    from: '',
    to: '',
  });
  
  const [settleData, setSettleData] = useState({
    bankAccountId: '',
    cardId: '',
    amountMajor: 0
  });

  const deferredSearch = useDeferredValue(filters.search ?? '');
  const activeAccounts = useMemo(() => snapshot.accounts.filter((account) => account.status === 'active'), [snapshot.accounts]);
  const activeCards = useMemo(() => snapshot.creditCards.filter((card) => card.status === 'active'), [snapshot.creditCards]);
  const activeCategories = snapshot.categories;

  const filteredTransactions = useMemo(() => {
    return snapshot.transactions.filter((transaction) => {
      if (filters.accountId && transaction.accountId !== filters.accountId) {
        return false;
      }
      if (filters.categoryId && transaction.categoryId !== filters.categoryId) {
        return false;
      }
      if (filters.from && transaction.occurredAt < filters.from) {
        return false;
      }
      if (filters.to && transaction.occurredAt > `${filters.to}T23:59:59.999Z`) {
        return false;
      }
      if (deferredSearch) {
        const term = deferredSearch.toLowerCase();
        return transaction.description.toLowerCase().includes(term) || transaction.categoryName.toLowerCase().includes(term);
      }
      return true;
    });
  }, [deferredSearch, filters.accountId, filters.categoryId, filters.from, filters.to, snapshot.transactions]);

  const displayedTransactions = filteredTransactions.slice(0, visibleCount);

  const form = useForm<TransactionFormInput, undefined, TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      accountId: '',
      occurredAt: new Date().toISOString().slice(0, 10),
      description: '',
      amountMajor: 0,
      direction: 'expense',
      categoryId: '',
      notes: '',
    },
  });

  const direction = form.watch('direction');
  const lastInitKey = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      lastInitKey.current = null;
      return;
    }

    const currentKey = `${mode}-${editing?.id ?? 'new'}`;
    if (lastInitKey.current === currentKey) return;
    
    lastInitKey.current = currentKey;

    if (mode === 'settle') {
      setSettleData({
        bankAccountId: activeAccounts[0]?.id ?? '',
        cardId: activeCards[0]?.id ?? '',
        amountMajor: toMajorUnits(activeCards[0]?.balanceMinor ?? 0)
      });
    } else {
      form.reset(
        editing
          ? {
              accountId: editing.accountId,
              occurredAt: editing.occurredAt.slice(0, 10),
              description: editing.description,
              amountMajor: toMajorUnits(editing.amountMinor),
              direction: editing.direction,
              categoryId: editing.categoryId,
              notes: editing.notes,
            }
          : {
              accountId: activeAccounts[0]?.id ?? '',
              occurredAt: new Date().toISOString().slice(0, 10),
              description: '',
              amountMajor: 0,
              direction: 'expense',
              categoryId: activeCategories.find((category) => category.kind === 'expense')?.id ?? '',
              notes: '',
            },
      );
    }
  }, [open, mode, editing, form, activeAccounts, activeCategories, activeCards]);

  const isSubmittingRef = useRef(false);

  const handleSave = form.handleSubmit(async (values) => {
    if (isSubmittingRef.current || busy) {
      console.log('Transactions: Submit ignored', { submitting: isSubmittingRef.current, busy });
      return;
    }
    console.log('Transactions: handleSave START');
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    
    try {
      await saveTransaction(
        {
          accountId: values.accountId,
          occurredAt: new Date(values.occurredAt).toISOString(),
          description: values.description,
          amountMinor: toMinorUnits(values.amountMajor),
          direction: values.direction,
          categoryId: values.categoryId,
          notes: values.notes,
        },
        editing?.id,
      );
      console.log('Transactions: saveTransaction complete, closing modal');
      setOpen(false);
    } catch (e) {
      console.error('Transactions: Save failed', e);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      console.log('Transactions: handleSave FINISH');
    }
  });

  const handleSettle = async () => {
    if (isSubmittingRef.current || busy) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      await settleCreditCard(settleData.bankAccountId, settleData.cardId, toMinorUnits(settleData.amountMajor));
      setOpen(false);
    } catch (e) {
      console.error('Settlement failed', e);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <section className="rounded-[2rem] bg-surface-container-low p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Ledger controls</p>
            <h2 className="mt-2 font-headline text-2xl font-extrabold text-on-surface">Chronological transaction feed</h2>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-on-primary shadow-lg shadow-primary/25"
            onClick={() => {
              setEditing(null);
              setMode('transaction');
              setOpen(true);
            }}
          >
            <Plus size={16} />
            <span>Add transaction</span>
          </button>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-outline" size={16} />
            <Input
              className="pl-11"
              placeholder="Search merchant, memo, or category"
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
            />
          </div>
          <Select value={filters.accountId} onChange={(event) => setFilters((current) => ({ ...current, accountId: event.target.value }))}>
            <option value="">All accounts</option>
            <optgroup label="Bank Accounts">
              {activeAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Credit Cards">
              {snapshot.creditCards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.nickname}
                </option>
              ))}
            </optgroup>
          </Select>
          <Select value={filters.categoryId} onChange={(event) => setFilters((current) => ({ ...current, categoryId: event.target.value }))}>
            <option value="">All categories</option>
            {snapshot.categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input type="date" value={filters.from} onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))} />
            <Input type="date" value={filters.to} onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))} />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        {displayedTransactions.length === 0 ? (
          <EmptyState title="No transactions match these filters" description="Adjust the filters to widen the feed." />
        ) : (
          <>
            {displayedTransactions.map((transaction) => (
              <article
                key={transaction.id}
                className="rounded-[1.8rem] bg-surface-container-lowest p-5 shadow-[0_20px_50px_rgba(15,32,77,0.08)]"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <button
                    type="button"
                    className="flex-1 text-left"
                    onClick={() => {
                      setEditing(transaction);
                      setMode('transaction');
                      setOpen(true);
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl p-3 text-sm font-bold text-white shadow-sm" style={{ backgroundColor: transaction.categoryColor }}>
                        {transaction.categoryName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-headline text-lg font-extrabold text-on-surface">{transaction.description}</p>
                        <p className="mt-1 text-sm text-on-surface-variant">
                          {transaction.accountName} · {transaction.categoryName}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-on-surface-variant">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <CalendarRange size={14} className="text-primary" />
                        {formatDate(transaction.occurredAt)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium opacity-60">
                        <Filter size={14} />
                        {formatRelativeDate(transaction.occurredAt)}
                      </span>
                    </div>
                  </button>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className={`font-headline text-2xl font-extrabold tracking-tight ${transaction.direction === 'income' ? 'text-secondary' : 'text-on-surface'}`}>
                        {transaction.direction === 'income' ? '+' : '-'}
                        {formatCurrencyFromMinor(transaction.amountMinor)}
                      </p>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-outline opacity-60">{transaction.direction}</p>
                    </div>
                    <button
                      type="button"
                      className="rounded-full bg-error-container p-3 text-on-error-container transition hover:bg-error hover:text-on-error"
                      onClick={() => void deleteTransaction(transaction.id)}
                      aria-label={`Delete ${transaction.description}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
            
            {filteredTransactions.length > visibleCount && (
              <button
                onClick={() => setVisibleCount(prev => prev + 10)}
                className="w-full py-6 flex items-center justify-center gap-2 text-primary font-bold uppercase tracking-widest text-xs hover:bg-surface-container-low rounded-3xl transition-colors"
              >
                <ChevronDown size={16} />
                <span>Show older transactions ({filteredTransactions.length - visibleCount} more)</span>
              </button>
            )}
          </>
        )}
      </section>

      <Modal open={open} onClose={() => setOpen(false)} title={mode === 'settle' ? 'Settle Credit Card' : (editing ? 'Edit transaction' : 'Add transaction')}>
        <div className="mb-6 flex rounded-2xl bg-surface-container-low p-1">
          <button
            type="button"
            className={`flex-1 rounded-xl py-2 text-sm font-bold transition ${mode === 'transaction' ? 'bg-primary text-on-primary shadow-md' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
            onClick={() => setMode('transaction')}
          >
            Transaction
          </button>
          <button
            type="button"
            className={`flex-1 rounded-xl py-2 text-sm font-bold transition ${mode === 'settle' ? 'bg-primary text-on-primary shadow-md' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
            onClick={() => setMode('settle')}
          >
            Settle Card
          </button>
        </div>

        {mode === 'settle' ? (
          <div className="space-y-4">
            <Field label="Pay From (Bank Account)">
              <Select 
                value={settleData.bankAccountId} 
                onChange={e => setSettleData(d => ({ ...d, bankAccountId: e.target.value }))}
              >
                {activeAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
            <Field label="Card to Settle">
              <Select 
                value={settleData.cardId} 
                onChange={e => {
                  const card = activeCards.find(c => c.id === e.target.value);
                  setSettleData(d => ({ 
                    ...d, 
                    cardId: e.target.value,
                    amountMajor: toMajorUnits(card?.balanceMinor ?? 0)
                  }));
                }}
              >
                {activeCards.map(c => <option key={c.id} value={c.id}>{c.nickname} ({formatCurrencyFromMinor(c.balanceMinor)})</option>)}
              </Select>
            </Field>
            <Field label="Settlement Amount">
              <Input 
                type="number" 
                step="0.01" 
                value={settleData.amountMajor}
                onChange={e => setSettleData(d => ({ ...d, amountMajor: parseFloat(e.target.value) }))}
              />
            </Field>
            <button 
              disabled={isSubmitting || busy}
              className="w-full rounded-full bg-primary py-4 font-semibold text-on-primary shadow-lg shadow-primary/25 mt-4 disabled:opacity-60"
              onClick={handleSettle}
            >
              {isSubmitting || busy ? 'Settleing...' : 'Confirm Settlement'}
            </button>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={handleSave}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Direction" error={form.formState.errors.direction?.message}>
                <Select {...form.register('direction')}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </Select>
              </Field>
              <Field label="Account or Card" error={form.formState.errors.accountId?.message}>
                <Select {...form.register('accountId')}>
                  <optgroup label="Bank Accounts">
                    {activeAccounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Credit Cards">
                    {snapshot.creditCards.filter(c => c.status === 'active').map((card) => (
                      <option key={card.id} value={card.id}>
                        {card.issuer} - {card.nickname}
                      </option>
                    ))}
                  </optgroup>
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date" error={form.formState.errors.occurredAt?.message}>
                <Input type="date" {...form.register('occurredAt')} />
              </Field>
              <Field label="Amount" error={form.formState.errors.amountMajor?.message}>
                <Input type="number" step="0.01" {...form.register('amountMajor')} />
              </Field>
            </div>
            <Field label="Description" error={form.formState.errors.description?.message}>
              <Input placeholder="Swiggy dinner" {...form.register('description')} />
            </Field>
            
            <Field label="Category" error={form.formState.errors.categoryId?.message}>
              <Select {...form.register('categoryId')}>
                <option value="">Select a category</option>
                {snapshot.categories
                  .filter((category) => category.kind === direction)
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Notes">
              <Textarea placeholder="Optional note" rows={2} {...form.register('notes')} />
            </Field>
            <button 
              type="submit" 
              disabled={isSubmitting || busy} 
              className="w-full rounded-full bg-primary py-4 font-semibold text-on-primary shadow-lg shadow-primary/25 disabled:opacity-60 transition hover:bg-primary/90 mt-4"
            >
              {isSubmitting || busy ? 'Saving...' : editing ? 'Save transaction' : 'Create transaction'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
