import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Area, AreaChart } from 'recharts';
import { TrendingDown, TrendingUp, Wallet, PieChart as PieIcon, BarChart3, History } from 'lucide-react';

import { useFinance } from '@/app/finance-provider';
import type { DateRange } from '@/domain/models';
import { EmptyState } from '@/features/common/empty-state';
import { StatCard } from '@/features/common/stat-card';
import { formatCurrencyFromMinor } from '@/shared/utils/format';

const rangeOptions = [
  { months: 1, label: '1M' },
  { months: 3, label: '3M' },
  { months: 6, label: '6M' },
];

export function ReportsScreen() {
  const { defaultRange, reportSummary } = useFinance();
  const [months, setMonths] = useState(3);
  
  const range = useMemo<DateRange>(() => {
    const to = new Date();
    const from = new Date(to.getFullYear(), to.getMonth() - (months - 1), 1);
    
    return { 
      from: from.toISOString(), 
      to: new Date(to.getFullYear(), to.getMonth() + 1, 0, 23, 59, 59).toISOString() 
    };
  }, [months]);

  const summary = useMemo(() => reportSummary(range), [reportSummary, range]);

  const avgMonthlySpend = summary.totals.expenseMinor / months;
  const topCategory = summary.spendingByCategory[0];

  return (
    <div className="space-y-6 pb-10">
      <section className="rounded-[2rem] bg-surface-container-low p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Financial Intelligence</p>
            <h2 className="mt-2 font-headline text-2xl font-extrabold text-on-surface">Data-driven sanctuary insights</h2>
          </div>
          <div className="inline-flex rounded-full bg-white/50 p-1 backdrop-blur-sm border border-outline/10 shadow-inner">
            {rangeOptions.map((option) => (
              <button
                key={option.months}
                type="button"
                className={`rounded-full px-6 py-2 text-xs font-bold transition-all duration-300 ${months === option.months ? 'bg-primary text-on-primary shadow-lg shadow-primary/25' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
                onClick={() => setMonths(option.months)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          label="Total Income" 
          value={formatCurrencyFromMinor(summary.totals.incomeMinor)} 
          icon={<TrendingUp className="text-secondary" size={18} />}
        />
        <StatCard 
          label="Total Expenses" 
          value={formatCurrencyFromMinor(summary.totals.expenseMinor)} 
          icon={<TrendingDown className="text-error" size={18} />}
        />
        <StatCard 
          label="Avg. Monthly Spend" 
          value={formatCurrencyFromMinor(Math.round(avgMonthlySpend))} 
          icon={<Wallet className="text-primary" size={18} />}
        />
        <StatCard 
          label="Top Category" 
          value={topCategory ? topCategory.label : 'N/A'} 
          hint={topCategory ? formatCurrencyFromMinor(topCategory.value) : ''}
          icon={<PieIcon className="text-tertiary" size={18} />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard 
          title="Spending Distribution" 
          subtitle="Breakdown of outflow across categories"
          icon={<PieIcon size={20} className="text-primary" />}
        >
          {summary.spendingByCategory.length === 0 ? (
            <EmptyState title="No expense data" description="Start logging expenses to see your spending patterns." />
          ) : (
            <div className="flex flex-col items-center">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie 
                    data={summary.spendingByCategory} 
                    dataKey="value" 
                    nameKey="label" 
                    innerRadius={80} 
                    outerRadius={110} 
                    paddingAngle={5}
                    stroke="none"
                  >
                    {summary.spendingByCategory.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={palette[index % palette.length]} cornerRadius={8} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                    formatter={(value: number) => formatCurrencyFromMinor(value)} 
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2">
                {summary.spendingByCategory.slice(0, 4).map((entry, index) => (
                  <div key={entry.label} className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full" style={{ backgroundColor: palette[index % palette.length] }} />
                    <span className="text-xs font-medium text-on-surface-variant truncate max-w-[100px]">{entry.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        <ChartCard 
          title="Cash Flow Trend" 
          subtitle="Income vs Expenses monthly view"
          icon={<BarChart3 size={20} className="text-primary" />}
        >
          <div className="mb-6 flex justify-center gap-6">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-[#16a34a]" />
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Income</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-[#dc2626]" />
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Expenses</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={summary.incomeVsExpense} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
              <XAxis 
                dataKey="label" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 12, fontWeight: 600, fill: 'var(--color-on-surface-variant)' }} 
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fontWeight: 600, fill: 'var(--color-on-surface-variant)' }}
                tickFormatter={(value) => `${value / 100}`} 
              />
              <Tooltip 
                contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                formatter={(value: number) => formatCurrencyFromMinor(value)} 
              />
              <Line 
                type="monotone" 
                dataKey="income" 
                stroke="#16a34a" 
                strokeWidth={4} 
                dot={{ r: 6, fill: '#16a34a', strokeWidth: 2, stroke: '#fff' }} 
                activeDot={{ r: 8 }}
              />
              <Line 
                type="monotone" 
                dataKey="expense" 
                stroke="#dc2626" 
                strokeWidth={4} 
                dot={{ r: 6, fill: '#dc2626', strokeWidth: 2, stroke: '#fff' }} 
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard 
        title="Balance Trajectory" 
        subtitle="Tracking total liquid assets over time"
        icon={<History size={20} className="text-primary" />}
      >
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={summary.balance} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0040a1" stopOpacity={0.1}/>
                <stop offset="95%" stopColor="#0040a1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
            <XAxis 
              dataKey="label" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 12, fontWeight: 600, fill: 'var(--color-on-surface-variant)' }} 
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 10, fontWeight: 600, fill: 'var(--color-on-surface-variant)' }}
              tickFormatter={(value) => `${value / 100}`} 
            />
            <Tooltip 
              contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
              formatter={(value: number) => formatCurrencyFromMinor(value)} 
            />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke="#0040a1" 
              strokeWidth={5} 
              fillOpacity={1} 
              fill="url(#colorBalance)"
              dot={{ r: 6, fill: '#0040a1', strokeWidth: 2, stroke: '#fff' }} 
              activeDot={{ r: 8 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

function ChartCard({ title, subtitle, icon, children }: { title: string; subtitle: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[2.5rem] bg-surface-container-lowest p-7 shadow-[0_30px_60px_rgba(15,32,77,0.05)] border border-outline/5">
      <div className="mb-6 flex items-start gap-4">
        {icon && <div className="rounded-2xl bg-surface-container-low p-3 shadow-sm">{icon}</div>}
        <div>
          <h3 className="font-headline text-xl font-extrabold text-on-surface">{title}</h3>
          <p className="text-sm leading-6 text-on-surface-variant">{subtitle}</p>
        </div>
      </div>
      <div>{children}</div>
    </section>
  );
}

const palette = ['#0040a1', '#16a34a', '#7c3aed', '#f97316', '#db2777', '#0f766e', '#ca8a04', '#475569'];
