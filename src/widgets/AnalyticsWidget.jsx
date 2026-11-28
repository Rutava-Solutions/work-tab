import React, { useMemo } from 'react';
import { ActionButton, Badge, Button, Divider, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import DataIcon from '@react-spectrum/s2/icons/Data';
import FileIcon from '@react-spectrum/s2/icons/File';
import People from '@react-spectrum/s2/icons/People';
import Wallet from '@react-spectrum/s2/icons/Wallet';
import { calculateDocTotals } from '../utils/billing.js';
import { formatMoney, parseMoneyValue } from '../utils/currency.js';
import { EXPENSE_CATEGORIES } from './ExpensesWidget.jsx';

const CAT_LABEL = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.id, c.label]));

function lastNMonthsKeys(n = 6) {
  const res = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString(undefined, { month: 'short' });
    res.push({ key, label });
  }
  return res;
}

function getCollectedForInvoice(inv) {
  const { total, amountPaid } = calculateDocTotals(inv);
  // Respect explicit partial/full payments; fallback to full total if manually marked Paid without payment rows
  if ((inv.payments || []).length > 0) return amountPaid;
  return inv.status === 'paid' ? total : 0;
}

export function AnalyticsWidget({ state, onNavigate }) {
  const invoices = state.invoices || [];
  const expenses = state.expenses || [];
  const leads = state.leads || [];
  const clients = state.clients || [];
  const currency = state.settings?.currency || 'USD';

  const metrics = useMemo(() => {
    let collectedRevenue = 0;
    let totalBilled = 0;
    let pendingPayments = 0;
    let overdueCount = 0;

    for (const inv of invoices) {
      const { total } = calculateDocTotals(inv);
      const paid = getCollectedForInvoice(inv);
      totalBilled += total;
      collectedRevenue += paid;
      const remaining = Math.max(0, total - paid);
      pendingPayments += remaining;
      if (inv.status === 'overdue' && remaining > 0) overdueCount += 1;
    }

    const totalExpenses = expenses.reduce((sum, e) => sum + parseMoneyValue(e.amount), 0);
    const netProfit = collectedRevenue - totalExpenses;
    const pipelineValue = leads.reduce((sum, l) => sum + parseMoneyValue(l.value), 0);
    const wonLeads = leads.filter((l) => l.status === 'won').length;

    const months = lastNMonthsKeys(6).map((m) => ({
      ...m,
      revenue: 0,
      expenses: 0
    }));
    const monthMap = Object.fromEntries(months.map((m) => [m.key, m]));

    for (const inv of invoices) {
      if (Array.isArray(inv.payments) && inv.payments.length > 0) {
        for (const p of inv.payments) {
          const mk = String(p.date || inv.issueDate || '').slice(0, 7);
          if (monthMap[mk]) monthMap[mk].revenue += parseMoneyValue(p.amount);
        }
      } else if (inv.status === 'paid') {
        const mk = String(inv.issueDate || '').slice(0, 7);
        if (monthMap[mk]) monthMap[mk].revenue += calculateDocTotals(inv).total;
      }
    }

    for (const exp of expenses) {
      const mk = String(exp.date || '').slice(0, 7);
      if (monthMap[mk]) monthMap[mk].expenses += parseMoneyValue(exp.amount);
    }

    const catTotals = {};
    for (const exp of expenses) {
      const cat = exp.category || 'other';
      catTotals[cat] = (catTotals[cat] || 0) + parseMoneyValue(exp.amount);
    }
    const topCategories = Object.entries(catTotals)
      .map(([id, val]) => ({ id, label: CAT_LABEL[id] || id, val }))
      .sort((a, b) => b.val - a.val);

    const maxBar = Math.max(1, ...months.flatMap((m) => [m.revenue, m.expenses]));

    return {
      collectedRevenue,
      totalBilled,
      pendingPayments,
      overdueCount,
      totalExpenses,
      netProfit,
      pipelineValue,
      wonLeads,
      months,
      maxBar,
      topCategories
    };
  }, [invoices, expenses, leads]);

  return (
    <article
      aria-label="Business analytics dashboard"
      className={style({
        gridColumnEnd: 'span 12',
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: { default: 16, sm: 20 },
        minHeight: '[540px]',
        display: 'flex',
        flexDirection: 'column',
        gap: 20
      })}
    >
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <DataIcon />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Business Analytics Dashboard</Text>
          <Badge variant="neutral" fillStyle="subtle" size="S">
            Currency: {currency}
          </Badge>
        </div>

        <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap' })}>
          <ActionButton size="S" onPress={() => onNavigate?.('invoices')}>
            <FileIcon />
            <Text>Invoices</Text>
          </ActionButton>
          <ActionButton size="S" onPress={() => onNavigate?.('expenses')}>
            <Wallet />
            <Text>Expenses</Text>
          </ActionButton>
          <ActionButton size="S" onPress={() => onNavigate?.('clients')}>
            <People />
            <Text>Clients ({clients.length})</Text>
          </ActionButton>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className={style({ display: 'grid', gridTemplateColumns: '[repeat(auto-fit, minmax(min(100%, 190px), 1fr))]', gap: 12 })}>
        <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 4 })}>
          <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>REVENUE COLLECTED</Text>
          <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>
            {formatMoney(metrics.collectedRevenue, currency)}
          </Text>
          <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
            {formatMoney(metrics.totalBilled, currency)} total invoiced
          </Text>
        </div>

        <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 4 })}>
          <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>TOTAL EXPENSES</Text>
          <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>
            {formatMoney(metrics.totalExpenses, currency)}
          </Text>
          <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
            {expenses.length} recorded transactions
          </Text>
        </div>

        <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 4 })}>
          <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>NET PROFIT</Text>
          <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>
            {formatMoney(metrics.netProfit, currency)}
          </Text>
          <Badge variant={metrics.netProfit >= 0 ? 'positive' : 'negative'} fillStyle="subtle" size="S">
            {metrics.netProfit >= 0 ? 'Profitable' : 'Deficit'}
          </Badge>
        </div>

        <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 4 })}>
          <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>PENDING PAYMENTS</Text>
          <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>
            {formatMoney(metrics.pendingPayments, currency)}
          </Text>
          <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
            {metrics.overdueCount > 0 ? `${metrics.overdueCount} overdue invoices` : 'Open receivables'}
          </Text>
        </div>

        <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 4 })}>
          <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>ACTIVE PIPELINE</Text>
          <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>
            {formatMoney(metrics.pipelineValue, currency)}
          </Text>
          <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
            {leads.length} leads · {metrics.wonLeads} won
          </Text>
        </div>
      </div>

      {/* Monthly Performance Chart + Expense Categories */}
      <div className={style({ display: 'grid', gridTemplateColumns: { default: '1fr', lg: '[minmax(0, 1.4fr) minmax(0, 0.85fr)]' }, gap: 16, alignItems: 'start' })}>
        <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 12 })}>
          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Monthly Performance (Last 6 Months)</Text>
            <div className={style({ display: 'flex', gap: 12, alignItems: 'center' })}>
              <Badge variant="positive" fillStyle="subtle" size="S">Revenue</Badge>
              <Badge variant="negative" fillStyle="subtle" size="S">Expenses</Badge>
            </div>
          </div>

          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg viewBox="0 0 600 200" width="100%" height="200" role="img" aria-label="Monthly Revenue vs Expenses chart">
              {metrics.months.map((m, idx) => {
                const groupX = 25 + idx * 95;
                const revH = Math.round((m.revenue / metrics.maxBar) * 140);
                const expH = Math.round((m.expenses / metrics.maxBar) * 140);
                return (
                  <g key={m.key}>
                    <rect x={groupX} y={162 - Math.max(revH, m.revenue > 0 ? 4 : 0)} width="26" height={Math.max(revH, m.revenue > 0 ? 4 : 2)} rx="4" fill="#274dea" />
                    <rect x={groupX + 32} y={162 - Math.max(expH, m.expenses > 0 ? 4 : 0)} width="26" height={Math.max(expH, m.expenses > 0 ? 4 : 2)} rx="4" fill="#e11d48" opacity="0.85" />
                    <text x={groupX + 29} y="186" textAnchor="middle" fill="currentColor" fontSize="12" opacity="0.78">
                      {m.label}
                    </text>
                  </g>
                );
              })}
              <line x1="12" y1="162" x2="588" y2="162" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
            </svg>
          </div>

          <Divider size="S" />

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 4 })}>
            {metrics.months.map((m) => {
              const net = m.revenue - m.expenses;
              return (
                <div key={m.key} className={style({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingY: 4 })}>
                  <Text styles={style({ font: 'body-xs', fontWeight: 'bold' })}>{m.key}</Text>
                  <div className={style({ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' })}>
                    <Text styles={style({ font: 'body-xs' })}>Rev: {formatMoney(m.revenue, currency)}</Text>
                    <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>Exp: {formatMoney(m.expenses, currency)}</Text>
                    <Badge variant={net >= 0 ? 'positive' : 'negative'} fillStyle="subtle" size="S">
                      Net: {formatMoney(net, currency)}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Expense Breakdown */}
        <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 12 })}>
          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Expenses by Category</Text>
            <Button variant="secondary" size="S" onPress={() => onNavigate?.('expenses')}>
              Manage
            </Button>
          </div>

          {metrics.topCategories.length === 0 ? (
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              Add expenses to see category distribution here.
            </Text>
          ) : (
            <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
              {metrics.topCategories.map((cat) => {
                const pct = metrics.totalExpenses > 0 ? Math.round((cat.val / metrics.totalExpenses) * 100) : 0;
                return (
                  <div key={cat.id} className={style({ display: 'flex', flexDirection: 'column', gap: 4 })}>
                    <div className={style({ display: 'flex', justifyContent: 'space-between', alignItems: 'center' })}>
                      <Text styles={style({ font: 'body-sm', fontWeight: 'medium' })}>{cat.label}</Text>
                      <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                        {formatMoney(cat.val, currency)} ({pct}%)
                      </Text>
                    </div>
                    <div style={{ height: 6, borderRadius: 999, background: 'rgba(128,128,128,0.18)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#274dea', borderRadius: 999 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
