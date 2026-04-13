import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

import { DatabaseClient } from '@/data/database/client';
import { SqlJsDatabaseAdapter } from '@/data/database/adapters/sqljs-adapter';
import { runMigrations } from '@/data/database/migrations';
import { createRepositories } from '@/data/repositories';
import { buildReportSummary } from '@/domain/services/reports';
import type { PhaseScenarioResult, PhaseTestReport } from '@/domain/models';
import { generateSalt, hashPassword } from '@/domain/security/password';

async function main() {
  await mkdir(reportDir, { recursive: true });

  const phase1 = await buildPhase1Report();
  const phase2 = await buildPhase2Report();
  const phase3 = await buildPhase3Report();

  await writeFile(path.join(reportDir, 'phase-1.json'), JSON.stringify(phase1, null, 2));
  await writeFile(path.join(reportDir, 'phase-2.json'), JSON.stringify(phase2, null, 2));
  await writeFile(path.join(reportDir, 'phase-3.json'), JSON.stringify(phase3, null, 2));
}

async function buildPhase1Report() {
  const env = await createPerformanceEnvironment();
  const thresholds = {
    accountSummaryP95Ms: 200,
    transactionFilterP95Ms: 200,
    reportAggregateP95Ms: 200,
  };

  const scenarios: PhaseScenarioResult[] = [];
  scenarios.push(await measureScenario('list-accounts', thresholds.accountSummaryP95Ms, async () => env.repositories.accounts.listAccounts()));
  scenarios.push(
    await measureScenario('filter-transactions', thresholds.transactionFilterP95Ms, async () =>
      env.repositories.transactions.listTransactions({ accountId: env.dataset.accountIds[0], search: 'Merchant 2' }),
    ),
  );
  scenarios.push(
    await measureScenario('report-aggregate', thresholds.reportAggregateP95Ms, async () =>
      buildReportSummary(
        await env.repositories.accounts.listAccounts(),
        await env.repositories.transactions.listTransactions(),
        await env.repositories.creditCards.listCreditCards(),
        await env.repositories.debts.listDebts(),
        { from: env.range.from, to: env.range.to },
      ),
    ),
  );

  return finalizeReport('phase-1', env, thresholds, scenarios);
}

async function buildPhase2Report() {
  const env = await createPerformanceEnvironment();
  const thresholds = {
    createTransactionMs: 500,
    updateTransactionMs: 500,
    deleteTransactionMs: 500,
    filterRefreshMs: 500,
  };

  const categories = await env.repositories.categories.listCategories();
  const expenseCategory = categories.find((category) => category.kind === 'expense')!;
  const incomeCategory = categories.find((category) => category.kind === 'income')!;
  const accountId = env.dataset.accountIds[0];

  const createScenario = await measureScenario('create-transaction', thresholds.createTransactionMs, async () => {
    await env.repositories.transactions.createTransaction({
      accountId,
      occurredAt: new Date().toISOString(),
      description: 'Playwright rehearsal',
      amountMinor: 25_000,
      direction: 'expense',
      categoryId: expenseCategory.id,
      notes: 'phase-2',
    });
  });

  const transactions = await env.repositories.transactions.listTransactions({ search: 'Playwright rehearsal' });
  const transactionId = transactions[0]!.id;

  const updateScenario = await measureScenario('update-transaction', thresholds.updateTransactionMs, async () => {
    await env.repositories.transactions.updateTransaction(transactionId, {
      accountId,
      occurredAt: new Date().toISOString(),
      description: 'Updated rehearsal',
      amountMinor: 55_000,
      direction: 'income',
      categoryId: incomeCategory.id,
      notes: 'phase-2',
    });
  });

  const deleteScenario = await measureScenario('delete-transaction', thresholds.deleteTransactionMs, async () => {
    await env.repositories.transactions.deleteTransaction(transactionId);
  });

  const filterScenario = await measureScenario('filter-refresh', thresholds.filterRefreshMs, async () => {
    await env.repositories.transactions.listTransactions({
      accountId,
      categoryId: expenseCategory.id,
      from: env.range.from,
      to: env.range.to,
      search: 'Merchant',
    });
  });

  return finalizeReport('phase-2', env, thresholds, [createScenario, updateScenario, deleteScenario, filterScenario]);
}

async function buildPhase3Report() {
  const env = await createPerformanceEnvironment();
  const thresholds = {
    creditCardQueryMs: 200,
    debtQueryMs: 200,
    reportRenderMs: 200,
  };

  const scenarios: PhaseScenarioResult[] = [
    await measureScenario('list-credit-cards', thresholds.creditCardQueryMs, async () => env.repositories.creditCards.listCreditCards()),
    await measureScenario('list-debts', thresholds.debtQueryMs, async () => env.repositories.debts.listDebts()),
    await measureScenario('spending-report', thresholds.reportRenderMs, async () => {
      const summary = buildReportSummary(
        await env.repositories.accounts.listAccounts(),
        await env.repositories.transactions.listTransactions(),
        await env.repositories.creditCards.listCreditCards(),
        await env.repositories.debts.listDebts(),
        { from: env.range.from, to: env.range.to },
      );
      return {
        slices: summary.spendingByCategory.length,
        netWorthPoints: summary.netWorth.length,
      };
    }),
  ];

  return finalizeReport('phase-3', env, thresholds, scenarios);
}

async function createPerformanceEnvironment() {
  const client = new DatabaseClient(new SqlJsDatabaseAdapter());
  await client.open();
  await runMigrations(client);
  const repositories = createRepositories(client);
  await repositories.categories.ensureSeeded();

  const salt = generateSalt();
  await repositories.profile.createProfile({
    name: 'Mouli',
    email: 'mouli@example.com',
    passwordHash: await hashPassword('secret123', salt),
    passwordSalt: salt,
    defaultCurrency: 'INR',
  });

  const accountIds: string[] = [];
  for (let index = 0; index < 25; index += 1) {
    await repositories.accounts.createAccount({
      name: `Account ${index + 1}`,
      type: index % 5 === 0 ? 'savings' : 'bank',
      institution: `Institution ${index + 1}`,
      balanceMinor: 100_000 + index * 25_000,
      status: 'active',
      notes: 'performance seed',
    });
  }

  const accounts = await repositories.accounts.listAccounts();
  accountIds.push(...accounts.map((account) => account.id));

  for (let index = 0; index < 12; index += 1) {
    await repositories.creditCards.createCreditCard({
      issuer: `Issuer ${index + 1}`,
      nickname: `Card ${index + 1}`,
      lastFour: `${1000 + index}`,
      limitMinor: 500_000 + index * 10_000,
      balanceMinor: 65_000 + index * 5_000,
      apr: 31 + index * 0.3,
      minimumDueMinor: 5_000 + index * 500,
      dueDay: ((index + 5) % 27) + 1,
      status: 'active',
      notes: 'performance seed',
    });
  }

  for (let index = 0; index < 12; index += 1) {
    await repositories.debts.createDebt({
      counterparty: `Counterparty ${index + 1}`,
      debtType: index % 2 === 0 ? 'payable' : 'receivable',
      paymentFrequency: (['weekly', 'biweekly', 'monthly', 'quarterly'][index % 4] as any),
      amountMinor: 80_000 + index * 10_000,
      outstandingMinor: 60_000 + index * 8_000,
      nextDueOn: new Date(Date.now() + index * 86_400_000).toISOString(),
      status: 'active',
      notes: 'performance seed',
    });
  }

  const categories = await repositories.categories.listCategories();
  const expenseCategories = categories.filter((category) => category.kind === 'expense');
  const incomeCategories = categories.filter((category) => category.kind === 'income');

  for (let index = 0; index < 10_000; index += 1) {
    const direction = index % 6 === 0 ? 'income' : 'expense';
    const category = direction === 'income' ? incomeCategories[index % incomeCategories.length] : expenseCategories[index % expenseCategories.length];
    const accountId = accountIds[index % accountIds.length];
    const occurredAt = new Date(Date.now() - (index % 365) * 86_400_000).toISOString();

    await repositories.transactions.createTransaction({
      accountId,
      occurredAt,
      description: `Merchant ${index % 97}`,
      amountMinor: 500 + (index % 250) * 100,
      direction,
      categoryId: category.id,
      notes: 'performance seed',
    });
  }

  return {
    client,
    repositories,
    dataset: {
      accountIds,
      categories: categories.length,
    },
    range: {
      from: new Date(Date.now() - 365 * 86_400_000).toISOString(),
      to: new Date().toISOString(),
    },
  };
}

async function measureScenario(name: string, thresholdMs: number, callback: () => Promise<unknown>): Promise<PhaseScenarioResult> {
  const durations: number[] = [];

  for (let iteration = 0; iteration < 5; iteration += 1) {
    const started = performance.now();
    await callback();
    durations.push(performance.now() - started);
  }

  const sorted = [...durations].sort((left, right) => left - right);
  const percentileIndex = Math.max(0, Math.ceil(sorted.length * 0.95) - 1);
  const durationMs = Number(sorted[percentileIndex].toFixed(2));

  return {
    name,
    status: durationMs <= thresholdMs ? 'passed' : 'failed',
    durationMs,
    thresholdMs,
  };
}

function finalizeReport(
  phase: PhaseTestReport['phase'],
  env: Awaited<ReturnType<typeof createPerformanceEnvironment>>,
  thresholds: Record<string, number>,
  scenarios: PhaseScenarioResult[],
): PhaseTestReport {
  const failed = scenarios.filter((scenario) => scenario.status === 'failed');
  const issues = failed.map((scenario) => ({
    area: scenario.name,
    message: `${scenario.name} exceeded the performance threshold.`,
    thresholdMs: scenario.thresholdMs,
    actualMs: scenario.durationMs,
  }));

  return {
    phase,
    generatedAt: new Date().toISOString(),
    environment: {
      runtime: 'node',
      platform: process.platform,
      mode: 'sql.js',
    },
    dataset: {
      accounts: env.dataset.accountIds.length,
      transactions: 10_000,
      creditCards: 12,
      debts: 12,
      categories: env.dataset.categories,
    },
    thresholds,
    metrics: Object.fromEntries(scenarios.map((scenario) => [scenario.name, scenario.durationMs])),
    scenarios,
    errorRate: Number((failed.length / scenarios.length).toFixed(3)),
    issues,
    passed: failed.length === 0,
  };
}

const reportDir = path.resolve(process.cwd(), 'test-reports');

void main();
