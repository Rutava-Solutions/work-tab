import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Content,
  Dialog,
  DialogContainer,
  Footer,
  Heading,
  Picker,
  PickerItem,
  Text,
  TextField,
  ToggleButton
} from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Add,
  Delete,
  ListMultiSelect,
  Wallet
} from '../ui/icons.jsx';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { todayIsoDate } from '../utils/billing.js';
import { formatMoney, parseMoneyValue } from '../utils/currency.js';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { makeId } from '../utils/storage.js';

export const EXPENSE_CATEGORIES = [
  { id: 'software', label: 'Software & SaaS' },
  { id: 'hosting', label: 'Hosting & Domains' },
  { id: 'contractors', label: 'Contractors' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'travel', label: 'Travel & Meals' },
  { id: 'office', label: 'Office & Gear' },
  { id: 'other', label: 'Other' }
];

const CAT_LABEL = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.id, c.label]));

export function ExpensesWidget({ state, onUpdateState, showToast }) {
  const expenses = state.expenses || [];
  const currency = state.settings?.currency || 'USD';

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('software');
  const [date, setDate] = useState(() => todayIsoDate(0));
  const [vendor, setVendor] = useState('');
  const [filterCat, setFilterCat] = useState('all');

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [addOpen, setAddOpen] = useState(false);
  const { confirmDialog, requestDelete } = useConfirmDelete();

  const monthPrefix = todayIsoDate(0).slice(0, 7);

  const stats = useMemo(() => {
    let total = 0;
    let thisMonth = 0;
    for (const e of expenses) {
      const val = parseMoneyValue(e.amount);
      total += val;
      if (String(e.date || '').startsWith(monthPrefix)) thisMonth += val;
    }
    return { total, thisMonth };
  }, [expenses, monthPrefix]);

  const filtered = useMemo(() => {
    const base = filterCat === 'all' ? expenses : expenses.filter((e) => e.category === filterCat);
    return [...base].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [expenses, filterCat]);

  const selectedExpenses = expenses.filter((e) => selectedIds.includes(e.id));

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    const val = parseMoneyValue(amount);
    if (!trimmed || val <= 0) {
      return showToast('Enter an expense description and amount > 0.', 'negative');
    }
    await onUpdateState((draft) => {
      draft.expenses = draft.expenses || [];
      draft.expenses.unshift({
        id: makeId('exp'),
        title: trimmed,
        amount: val,
        category,
        date: date || todayIsoDate(0),
        vendor: vendor.trim(),
        createdAt: Date.now()
      });
    });
    setTitle('');
    setAmount('');
    setVendor('');
    setAddOpen(false);
    showToast('Expense recorded!', 'positive');
  };

  return (
    <article
      aria-label="Expense tracker"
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
        gap: 16
      })}
    >
      <div className="wt-section-sticky-header">
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <Wallet />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Expenses</Text>
          <Badge variant="neutral" fillStyle="subtle" size="S">
            {expenses.length} entries
          </Badge>
          <Badge variant="negative" fillStyle="subtle" size="S">
            Total: {formatMoney(stats.total, currency)}
          </Badge>
          <Badge variant="notice" fillStyle="subtle" size="S">
            This Month: {formatMoney(stats.thisMonth, currency)}
          </Badge>
        </div>

        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <Picker
            aria-label="Filter expenses by category"
            selectedKey={filterCat}
            onSelectionChange={(k) => setFilterCat(String(k))}
            styles={style({ width: 170 })}
          >
            <PickerItem id="all">All Categories</PickerItem>
            {EXPENSE_CATEGORIES.map((c) => (
              <PickerItem key={c.id} id={c.id}>
                {c.label}
              </PickerItem>
            ))}
          </Picker>
          <ToggleButton
            size="S"
            isSelected={selectMode}
            onChange={(val) => {
              setSelectMode(val);
              if (!val) setSelectedIds([]);
            }}
          >
            <ListMultiSelect />
            <Text>Select</Text>
          </ToggleButton>
          <Button variant="accent" size="S" onPress={() => setAddOpen(true)}>
            <Add />
            <Text>New Expense</Text>
          </Button>
        </div>
      </div>

      {selectMode && (
        <BulkActionBar
          totalCount={filtered.length}
          selectedIds={selectedIds}
          onSelectAll={() => setSelectedIds(filtered.map((e) => e.id))}
          onClearSelection={() => setSelectedIds([])}
          onExitSelectMode={() => {
            setSelectMode(false);
            setSelectedIds([]);
          }}
          onExportCsv={() => {
            exportItemsCsv(
              'expenses-export.csv',
              [
                { header: 'Title', accessor: 'title' },
                { header: 'Category', accessor: (e) => CAT_LABEL[e.category] || e.category },
                { header: 'Vendor', accessor: 'vendor' },
                { header: 'Date', accessor: 'date' },
                { header: 'Amount', accessor: 'amount' }
              ],
              selectedExpenses
            );
            showToast(`Exported ${selectedExpenses.length} expenses as CSV!`, 'positive');
          }}
          onExportJson={() => {
            exportItemsJson('expenses-export.json', selectedExpenses);
            showToast(`Exported ${selectedExpenses.length} expenses as JSON!`, 'positive');
          }}
          onDeleteSelected={async () => {
            await onUpdateState((draft) => {
              draft.expenses = (draft.expenses || []).filter((e) => !selectedIds.includes(e.id));
            });
            showToast(`Deleted ${selectedIds.length} expenses.`);
            setSelectedIds([]);
          }}
        />
      )}

      {filtered.length === 0 ? (
        <div className={`wt-subcard ${style({ padding: 24, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center', flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 })}`}>
          <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>No expenses logged yet</Text>
          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
            Track tools, hosting, contractor payouts, and travel to calculate net profit in Analytics.
          </Text>
          <Button variant="accent" size="M" onPress={() => setAddOpen(true)}>
            <Add />
            <Text>Add Expense</Text>
          </Button>
        </div>
      ) : (
        <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
          {filtered.map((exp) => (
            <div
              key={exp.id}
              className={`wt-subcard ${style({
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                paddingX: 16,
                paddingY: 12,
                borderRadius: 'lg',
                backgroundColor: 'layer-1',
                flexWrap: 'wrap'
              })}`}
            >
              <div className={style({ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 })}>
                {selectMode && (
                  <Checkbox
                    aria-label={`Select ${exp.title}`}
                    isSelected={selectedIds.includes(exp.id)}
                    onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, exp.id))}
                  />
                )}
                <div className={style({ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 })}>
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                    <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{exp.title}</Text>
                    <Badge variant="neutral" fillStyle="subtle" size="S">
                      {CAT_LABEL[exp.category] || exp.category}
                    </Badge>
                  </div>
                  <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                    {[exp.date, exp.vendor].filter(Boolean).join(' · ')}
                  </Text>
                </div>
              </div>

              <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                  {formatMoney(exp.amount, currency)}
                </Text>
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label={`Delete ${exp.title}`}
                  onPress={() =>
                    requestDelete({
                      title: `Delete expense "${exp.title}"?`,
                      message: `Remove ${formatMoney(exp.amount, currency)} expense entry permanently?`,
                      confirmLabel: 'Delete Expense',
                      onConfirm: () =>
                        onUpdateState((draft) => {
                          draft.expenses = (draft.expenses || []).filter((e) => e.id !== exp.id);
                        })
                    })
                  }
                >
                  <Delete />
                </ActionButton>
              </div>
            </div>
          ))}
        </div>
      )}
      <DialogContainer onDismiss={() => setAddOpen(false)}>
        {addOpen && (
          <Dialog size="M" isDismissible>
            <Heading>New Expense</Heading>
            <Content>
              <form
                id="add-expense-form"
                onSubmit={handleAdd}
                className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}
              >
                <div className={style({ display: 'grid', gridTemplateColumns: { default: 'minmax(0, 1fr)', sm: '[repeat(2, minmax(0, 1fr))]' }, gap: 12 })}>
                  <TextField label="Description" placeholder="Figma Pro, Cloud Server..." value={title} onChange={setTitle} isRequired autoFocus />
                  <TextField label={`Amount (${currency})`} placeholder="49" value={amount} onChange={setAmount} isRequired />
                  <Picker label="Category" selectedKey={category} onSelectionChange={(k) => setCategory(String(k))}>
                    {EXPENSE_CATEGORIES.map((c) => (
                      <PickerItem key={c.id} id={c.id}>
                        {c.label}
                      </PickerItem>
                    ))}
                  </Picker>
                  <TextField label="Vendor (Optional)" placeholder="Vercel, AWS..." value={vendor} onChange={setVendor} />
                </div>
                <TextField label="Date" type="date" value={date} onChange={setDate} />
              </form>
            </Content>
            <Footer>
              <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
                <Button variant="secondary" onPress={() => setAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" form="add-expense-form" variant="accent">
                  <Add />
                  <Text>Add Expense</Text>
                </Button>
              </div>
            </Footer>
          </Dialog>
        )}
      </DialogContainer>

      {confirmDialog}
    </article>
  );
}
