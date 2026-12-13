import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Content,
  Dialog,
  DialogContainer,
  Footer,
  Heading,
  Picker,
  PickerItem,
  SearchField,
  SegmentedControl,
  SegmentedControlItem,
  Text,
  TextField
} from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Add,
  Delete,
  Edit,
  Email,
  Link as LinkIcon,
  Prompt as PromptIcon,
  Tag,
  Wallet
} from '../ui/icons.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { formatMoney } from '../utils/currency.js';
import {
  DEFAULT_EMAIL_CATEGORIES,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_LINK_CATEGORIES,
  DEFAULT_PROMPT_CATEGORIES,
  makeId
} from '../utils/storage.js';

function slugifyId(label) {
  return String(label || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || makeId('cat');
}

function ObjectCategoryCard({
  title,
  subtitle,
  icon: Icon,
  items,
  usageMap,
  placeholder,
  onAdd,
  onDelete,
  showToast
}) {
  const [newLabel, setNewLabel] = useState('');

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    const trimmed = newLabel.trim();
    if (!trimmed) return showToast('Enter a category name.', 'negative');
    const duplicate = items.some((c) => c.label.trim().toLowerCase() === trimmed.toLowerCase());
    if (duplicate) return showToast(`"${trimmed}" already exists.`, 'negative');
    await onAdd(trimmed);
    setNewLabel('');
  };

  return (
    <div
      className={style({
        backgroundColor: 'layer-1',
        borderRadius: 'lg',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      })}
    >
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
          <Icon />
          <div className={style({ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{title}</Text>
            <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>{subtitle}</Text>
          </div>
        </div>
        <Badge variant="neutral" fillStyle="subtle" size="S">
          {items.length}
        </Badge>
      </div>

      <form
        onSubmit={handleSubmit}
        className={style({ display: 'flex', alignItems: 'center', gap: 8 })}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <TextField
            aria-label={`Add ${title}`}
            placeholder={placeholder}
            value={newLabel}
            onChange={setNewLabel}
          />
        </div>
        <ActionButton
          aria-label={`Add to ${title}`}
          onPress={() => handleSubmit()}
        >
          <Add />
        </ActionButton>
      </form>

      <div className={style({ display: 'flex', flexWrap: 'wrap', gap: 8 })}>
        {items.map((item) => {
          const usedCount = usageMap[item.id] || 0;
          return (
            <div
              key={item.id}
              className="wt-subcard"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 10px',
                borderRadius: 9999,
                border: '1px solid rgba(128, 128, 128, 0.25)'
              }}
            >
              <Text styles={style({ font: 'body-xs', fontWeight: 'medium' })}>{item.label}</Text>
              {usedCount > 0 && (
                <Badge variant="accent" fillStyle="subtle" size="S">
                  {usedCount}
                </Badge>
              )}
              {items.length > 1 && (
                <button
                  type="button"
                  aria-label={`Delete category ${item.label}`}
                  onClick={() => onDelete(item, usedCount)}
                  style={{
                    appearance: 'none',
                    border: 'none',
                    background: 'transparent',
                    color: 'inherit',
                    opacity: 0.68,
                    cursor: 'pointer',
                    padding: 2,
                    display: 'inline-flex',
                    alignItems: 'center'
                  }}
                >
                  <Delete />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TaxonomyWidget({ state, onUpdateState, showToast }) {
  const services = state.services || [];
  const currency = state.settings?.currency || 'USD';

  const promptCategories =
    Array.isArray(state.promptCategories) && state.promptCategories.length > 0
      ? state.promptCategories
      : DEFAULT_PROMPT_CATEGORIES;
  const expenseCategories =
    Array.isArray(state.expenseCategories) && state.expenseCategories.length > 0
      ? state.expenseCategories
      : DEFAULT_EXPENSE_CATEGORIES;
  const emailCategories =
    Array.isArray(state.emailCategories) && state.emailCategories.length > 0
      ? state.emailCategories
      : DEFAULT_EMAIL_CATEGORIES;
  const linkCategories =
    Array.isArray(state.linkCategories) && state.linkCategories.length > 0
      ? state.linkCategories
      : DEFAULT_LINK_CATEGORIES;

  const [scope, setScope] = useState('all'); // 'all' | 'catalog' | 'categories'
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [svcModal, setSvcModal] = useState(null); // null | { mode: 'add'|'edit', id?, name, type, price }
  const { confirmDialog, requestDelete } = useConfirmDelete();

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((svc) => {
      if (typeFilter !== 'all' && svc.type !== typeFilter) return false;
      if (!q) return true;
      return `${svc.name} ${svc.type} ${svc.price}`.toLowerCase().includes(q);
    });
  }, [services, search, typeFilter]);

  const promptUsage = useMemo(() => {
    const counts = {};
    for (const p of state.prompts || []) {
      const key = p.category || '';
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [state.prompts]);

  const expenseUsage = useMemo(() => {
    const counts = {};
    for (const ex of state.expenses || []) {
      const key = ex.category || 'other';
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [state.expenses]);

  const emailUsage = useMemo(() => {
    const counts = {};
    for (const em of state.emailTemplates || []) {
      const key = em.category || 'custom';
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [state.emailTemplates]);

  const linkUsage = useMemo(() => {
    const counts = {};
    for (const lk of state.business?.links || []) {
      const key = lk.category || 'other';
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [state.business?.links]);

  const handleSaveService = async (e) => {
    e?.preventDefault?.();
    if (!svcModal) return;
    const trimmed = String(svcModal.name || '').trim();
    if (!trimmed) return showToast('Enter a product or service name.', 'negative');
    const duplicate = services.some(
      (s) => s.id !== svcModal.id && String(s.name || '').trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) return showToast(`"${trimmed}" already exists in catalog.`, 'negative');

    await onUpdateState((draft) => {
      draft.services = draft.services || [];
      if (svcModal.mode === 'edit' && svcModal.id) {
        const idx = draft.services.findIndex((s) => s.id === svcModal.id);
        if (idx >= 0) {
          draft.services[idx] = {
            ...draft.services[idx],
            name: trimmed,
            type: svcModal.type || 'service',
            price: String(svcModal.price || '').trim()
          };
        }
      } else {
        draft.services.push({
          id: makeId('svc'),
          name: trimmed,
          type: svcModal.type || 'service',
          price: String(svcModal.price || '').trim()
        });
      }
    });
    showToast(svcModal.mode === 'edit' ? 'Updated offering!' : 'Added to Products & Services!', 'positive');
    setSvcModal(null);
  };

  const totalCategoryCount =
    promptCategories.length +
    expenseCategories.length +
    emailCategories.length +
    linkCategories.length;

  return (
    <article
      aria-label="Taxonomy management"
      className={style({
        gridColumnEnd: 'span 12',
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: { default: 16, sm: 20 },
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      })}
    >
      <div className="wt-section-sticky-header">
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <Tag />
          <Heading styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>Taxonomy</Heading>
          <Badge variant="accent" fillStyle="subtle" size="S">
            {services.length} offerings
          </Badge>
          <Badge variant="neutral" fillStyle="subtle" size="S">
            {totalCategoryCount} categories
          </Badge>
        </div>

        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <SegmentedControl
            size="S"
            aria-label="Taxonomy view filter"
            selectedKey={scope}
            onSelectionChange={(k) => setScope(String(k))}
          >
            <SegmentedControlItem id="all">All</SegmentedControlItem>
            <SegmentedControlItem id="catalog">Products &amp; Services</SegmentedControlItem>
            <SegmentedControlItem id="categories">Section Categories</SegmentedControlItem>
          </SegmentedControl>

          <Button
            variant="accent"
            size="S"
            onPress={() => setSvcModal({ mode: 'add', name: '', type: 'service', price: '' })}
          >
            <Add />
            <Text>Add Offering</Text>
          </Button>
        </div>
      </div>

      {/* Section 1: Products & Services Catalog */}
      {(scope === 'all' || scope === 'catalog') && (
        <section
          aria-label="Products and Services Catalog"
          className={style({
            backgroundColor: 'layer-1',
            borderRadius: 'lg',
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: 'gray-200',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          })}
        >
          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
            <div className={style({ display: 'flex', flexDirection: 'column', gap: 4 })}>
              <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Products &amp; Services Catalog</Text>
              <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                Used in Leads pipeline tagging and Invoice / Quotation line item dropdowns.
              </Text>
            </div>

            <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
              <SearchField
                aria-label="Search products and services"
                placeholder="Search catalog..."
                value={search}
                onChange={setSearch}
              />
              <Picker
                aria-label="Filter offering type"
                selectedKey={typeFilter}
                onSelectionChange={(k) => setTypeFilter(String(k))}
                styles={style({ width: 132 })}
              >
                <PickerItem id="all">All Types</PickerItem>
                <PickerItem id="service">Services</PickerItem>
                <PickerItem id="product">Products</PickerItem>
              </Picker>
            </div>
          </div>

          {filteredServices.length === 0 ? (
            <div className="wt-subcard" style={{ padding: 20, borderRadius: 12, textAlign: 'center' }}>
              <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                {services.length === 0
                  ? 'No products or services yet. Click "Add Offering" or create one straight inside an Invoice / Quotation.'
                  : 'No matching offerings.'}
              </Text>
            </div>
          ) : (
            <div
              className={style({
                display: 'grid',
                gridTemplateColumns: '[repeat(auto-fill, minmax(min(100%, 260px), 1fr))]',
                gap: 12
              })}
            >
              {filteredServices.map((svc) => (
                <div
                  key={svc.id}
                  className="wt-subcard"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: '1px solid rgba(128, 128, 128, 0.24)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12
                  }}
                >
                  <div className={style({ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 })}>
                    <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>{svc.name}</Text>
                    <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                      <Badge variant="neutral" fillStyle="subtle" size="S">
                        {svc.type === 'product' ? 'Product' : 'Service'}
                      </Badge>
                      {svc.price && (
                        <Badge variant="positive" fillStyle="subtle" size="S">
                          {formatMoney(svc.price, currency)}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 })}>
                    <ActionButton
                      isQuiet
                      size="S"
                      aria-label={`Edit ${svc.name}`}
                      onPress={() =>
                        setSvcModal({
                          mode: 'edit',
                          id: svc.id,
                          name: svc.name || '',
                          type: svc.type || 'service',
                          price: svc.price || ''
                        })
                      }
                    >
                      <Edit />
                    </ActionButton>
                    <ActionButton
                      isQuiet
                      size="S"
                      aria-label={`Delete ${svc.name}`}
                      onPress={() =>
                        requestDelete({
                          title: `Delete "${svc.name}"?`,
                          message: 'Remove this offering from your Products & Services catalog?',
                          confirmLabel: 'Delete Offering',
                          onConfirm: async () => {
                            await onUpdateState((draft) => {
                              draft.services = (draft.services || []).filter((x) => x.id !== svc.id);
                            });
                            showToast(`Deleted "${svc.name}".`);
                          }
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
        </section>
      )}

      {/* Section 2: All Workspace Section Categories */}
      {(scope === 'all' || scope === 'categories') && (
        <section
          aria-label="Workspace Section Categories"
          className={style({
            display: 'grid',
            gridTemplateColumns: { default: 'minmax(0, 1fr)', md: '[repeat(2, minmax(0, 1fr))]' },
            gap: 16
          })}
        >
          <ObjectCategoryCard
            title="Prompt Library Categories"
            subtitle="Used to organize saved AI prompts"
            icon={PromptIcon}
            placeholder="Add prompt category..."
            items={promptCategories.map((label) => ({ id: label, label }))}
            usageMap={promptUsage}
            showToast={showToast}
            onAdd={async (label) => {
              await onUpdateState((draft) => {
                draft.promptCategories = Array.isArray(draft.promptCategories) && draft.promptCategories.length > 0
                  ? draft.promptCategories
                  : [...DEFAULT_PROMPT_CATEGORIES];
                if (!draft.promptCategories.some((c) => c.toLowerCase() === label.toLowerCase())) {
                  draft.promptCategories.push(label);
                }
              });
              showToast(`Added prompt category "${label}"`, 'positive');
            }}
            onDelete={(item, usedCount) =>
              requestDelete({
                title: `Delete "${item.label}"?`,
                message:
                  usedCount > 0
                    ? `${usedCount} prompt(s) still reference this category. Remove it from Prompt Library categories?`
                    : `Remove "${item.label}" from Prompt Library categories?`,
                confirmLabel: 'Remove Category',
                onConfirm: async () => {
                  await onUpdateState((draft) => {
                    const list = Array.isArray(draft.promptCategories) && draft.promptCategories.length > 0
                      ? draft.promptCategories
                      : [...DEFAULT_PROMPT_CATEGORIES];
                    draft.promptCategories = list.filter((c) => c !== item.label);
                  });
                  showToast('Prompt category removed.');
                }
              })
            }
          />

          <ObjectCategoryCard
            title="Expense Categories"
            subtitle="Used in Expense Tracker & Business Analytics"
            icon={Wallet}
            placeholder="Add expense category..."
            items={expenseCategories}
            usageMap={expenseUsage}
            showToast={showToast}
            onAdd={async (label) => {
              const id = slugifyId(label);
              await onUpdateState((draft) => {
                draft.expenseCategories = Array.isArray(draft.expenseCategories) && draft.expenseCategories.length > 0
                  ? draft.expenseCategories
                  : [...DEFAULT_EXPENSE_CATEGORIES];
                const uniqueId = draft.expenseCategories.some((c) => c.id === id) ? makeId('expcat') : id;
                draft.expenseCategories.push({ id: uniqueId, label });
              });
              showToast(`Added expense category "${label}"`, 'positive');
            }}
            onDelete={(item, usedCount) =>
              requestDelete({
                title: `Delete "${item.label}"?`,
                message:
                  usedCount > 0
                    ? `${usedCount} expense(s) use this category. Remove "${item.label}" from Expense Categories?`
                    : `Remove "${item.label}" from Expense Categories?`,
                confirmLabel: 'Remove Category',
                onConfirm: async () => {
                  await onUpdateState((draft) => {
                    const list = Array.isArray(draft.expenseCategories) && draft.expenseCategories.length > 0
                      ? draft.expenseCategories
                      : [...DEFAULT_EXPENSE_CATEGORIES];
                    draft.expenseCategories = list.filter((c) => c.id !== item.id);
                  });
                  showToast('Expense category removed.');
                }
              })
            }
          />

          <ObjectCategoryCard
            title="Email Template Categories"
            subtitle="Used to organize reusable outreach templates"
            icon={Email}
            placeholder="Add email category..."
            items={emailCategories}
            usageMap={emailUsage}
            showToast={showToast}
            onAdd={async (label) => {
              const id = slugifyId(label);
              await onUpdateState((draft) => {
                draft.emailCategories = Array.isArray(draft.emailCategories) && draft.emailCategories.length > 0
                  ? draft.emailCategories
                  : [...DEFAULT_EMAIL_CATEGORIES];
                const uniqueId = draft.emailCategories.some((c) => c.id === id) ? makeId('mailcat') : id;
                draft.emailCategories.push({ id: uniqueId, label });
              });
              showToast(`Added email category "${label}"`, 'positive');
            }}
            onDelete={(item, usedCount) =>
              requestDelete({
                title: `Delete "${item.label}"?`,
                message:
                  usedCount > 0
                    ? `${usedCount} email template(s) use this category. Remove "${item.label}"?`
                    : `Remove "${item.label}" from Email Template Categories?`,
                confirmLabel: 'Remove Category',
                onConfirm: async () => {
                  await onUpdateState((draft) => {
                    const list = Array.isArray(draft.emailCategories) && draft.emailCategories.length > 0
                      ? draft.emailCategories
                      : [...DEFAULT_EMAIL_CATEGORIES];
                    draft.emailCategories = list.filter((c) => c.id !== item.id);
                  });
                  showToast('Email category removed.');
                }
              })
            }
          />

          <ObjectCategoryCard
            title="Quick Link Categories"
            subtitle="Used in Business Links & Home Dashboard"
            icon={LinkIcon}
            placeholder="Add link category..."
            items={linkCategories}
            usageMap={linkUsage}
            showToast={showToast}
            onAdd={async (label) => {
              const id = slugifyId(label);
              await onUpdateState((draft) => {
                draft.linkCategories = Array.isArray(draft.linkCategories) && draft.linkCategories.length > 0
                  ? draft.linkCategories
                  : [...DEFAULT_LINK_CATEGORIES];
                const uniqueId = draft.linkCategories.some((c) => c.id === id) ? makeId('lnkcat') : id;
                draft.linkCategories.push({ id: uniqueId, label });
              });
              showToast(`Added link category "${label}"`, 'positive');
            }}
            onDelete={(item, usedCount) =>
              requestDelete({
                title: `Delete "${item.label}"?`,
                message:
                  usedCount > 0
                    ? `${usedCount} quick link(s) use this category. Remove "${item.label}"?`
                    : `Remove "${item.label}" from Quick Link Categories?`,
                confirmLabel: 'Remove Category',
                onConfirm: async () => {
                  await onUpdateState((draft) => {
                    const list = Array.isArray(draft.linkCategories) && draft.linkCategories.length > 0
                      ? draft.linkCategories
                      : [...DEFAULT_LINK_CATEGORIES];
                    draft.linkCategories = list.filter((c) => c.id !== item.id);
                  });
                  showToast('Quick link category removed.');
                }
              })
            }
          />
        </section>
      )}

      <DialogContainer onDismiss={() => setSvcModal(null)}>
        {svcModal && (
          <Dialog size="S" isDismissible>
            <Heading>{svcModal.mode === 'edit' ? 'Edit Offering' : 'Add Product or Service'}</Heading>
            <Content>
              <form
                id="taxonomy-svc-form"
                onSubmit={handleSaveService}
                className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}
              >
                <TextField
                  label="Offering Name"
                  placeholder="UI/UX Audit, Hosting Plan..."
                  value={svcModal.name}
                  onChange={(v) => setSvcModal((s) => ({ ...s, name: v }))}
                  isRequired
                  autoFocus
                />
                <Picker
                  label="Type"
                  selectedKey={svcModal.type}
                  onSelectionChange={(k) => setSvcModal((s) => ({ ...s, type: String(k) }))}
                >
                  <PickerItem id="service">Service</PickerItem>
                  <PickerItem id="product">Product</PickerItem>
                </Picker>
                <TextField
                  label={`Default Rate / Price (${currency}, optional)`}
                  placeholder="e.g. 1500"
                  value={svcModal.price}
                  onChange={(v) => setSvcModal((s) => ({ ...s, price: v }))}
                />
              </form>
            </Content>
            <Footer>
              <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
                <Button variant="secondary" onPress={() => setSvcModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" form="taxonomy-svc-form" variant="accent">
                  {svcModal.mode === 'edit' ? 'Save Changes' : 'Add Offering'}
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
