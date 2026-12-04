import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Footer,
  Heading,
  Picker,
  PickerItem,
  SearchField,
  Switch,
  Text,
  TextArea,
  TextField,
  ToggleButton
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Copy from '@react-spectrum/s2/icons/Copy';
import Delete from '@react-spectrum/s2/icons/Delete';
import Duplicate from '@react-spectrum/s2/icons/Duplicate';
import Edit from '@react-spectrum/s2/icons/Edit';
import Folder from '@react-spectrum/s2/icons/Folder';
import ListMultiSelect from '@react-spectrum/s2/icons/ListMultiSelect';
import MagicWand from '@react-spectrum/s2/icons/MagicWand';
import PromptIcon from '@react-spectrum/s2/icons/Prompt';
import Star from '@react-spectrum/s2/icons/Star';
import StarFilled from '@react-spectrum/s2/icons/StarFilled';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { DEFAULT_PROMPT_CATEGORIES, makeId } from '../utils/storage.js';

const STARTER_PROMPTS = [
  {
    title: 'Senior Code Reviewer',
    category: 'Coding & Dev',
    model: 'Claude / GPT',
    tags: ['code-review', 'bugs', 'refactor'],
    favorite: true,
    body: 'Review the following code for correctness, edge cases, security issues, and unnecessary complexity.\n\nContext: {{context}}\n\nRespond with:\n1. Critical bugs first\n2. Minimal diff fixes\n3. Why each change matters'
  },
  {
    title: 'Landing Page Hero Rewrite',
    category: 'Marketing & Copy',
    model: 'Claude / GPT',
    tags: ['saas', 'headline', 'conversion'],
    favorite: true,
    body: 'Write 5 high-converting hero headlines and subheadlines for {{product}} targeting {{audience}}.\n\nFocus on concrete outcomes, zero buzzwords, and under 10 words per headline.'
  },
  {
    title: 'Cold Client Discovery Email',
    category: 'Sales & Outreach',
    model: 'Any AI',
    tags: ['outreach', 'agency', 'lead'],
    favorite: false,
    body: 'Draft a short, human 90-word cold outreach email to {{prospect_name}} at {{company}} highlighting how we can improve {{pain_point}} with a soft 15-minute call CTA.'
  }
];

function extractPromptVariables(text) {
  const found = [];
  const seen = new Set();
  String(text || '').replace(/\{\{\s*([a-zA-Z0-9_-]+)\s*\}\}/g, (_, name) => {
    if (!seen.has(name)) {
      seen.add(name);
      found.push(name);
    }
    return '';
  });
  return found;
}

function PromptEditorDialog({ existingPrompt, categories, onClose, onSave, showToast }) {
  const safeCats = categories.length > 0 ? categories : DEFAULT_PROMPT_CATEGORIES;
  const [title, setTitle] = useState(existingPrompt?.title || '');
  const [category, setCategory] = useState(
    existingPrompt?.category && safeCats.includes(existingPrompt.category)
      ? existingPrompt.category
      : safeCats[0]
  );
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [model, setModel] = useState(existingPrompt?.model || '');
  const [tagsText, setTagsText] = useState(
    Array.isArray(existingPrompt?.tags) ? existingPrompt.tags.join(', ') : ''
  );
  const [favorite, setFavorite] = useState(Boolean(existingPrompt?.favorite));
  const [body, setBody] = useState(existingPrompt?.body || '');

  const approxTokens = Math.max(0, Math.ceil((body || '').trim().length / 4));
  const varsFound = useMemo(() => extractPromptVariables(body), [body]);

  const handleSubmit = async () => {
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();
    if (!trimmedTitle) {
      showToast('Enter a prompt title.', 'negative');
      return;
    }
    if (!trimmedBody) {
      showToast('Enter your prompt text.', 'negative');
      return;
    }
    const chosenCat = creatingCategory ? newCategoryName.trim() : category;
    if (!chosenCat) {
      showToast('Pick or enter a category name.', 'negative');
      return;
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    await onSave(
      {
        id: existingPrompt?.id || makeId('prm'),
        title: trimmedTitle,
        category: chosenCat,
        model: model.trim(),
        tags,
        favorite,
        usageCount: existingPrompt?.usageCount || 0,
        createdAt: existingPrompt?.createdAt || Date.now(),
        updatedAt: Date.now(),
        body: trimmedBody
      },
      creatingCategory ? chosenCat : null
    );
    onClose();
  };

  return (
    <Dialog size="L" isDismissible>
      <Heading>{existingPrompt ? 'Edit Prompt' : 'New Prompt'}</Heading>
      <Content>
        <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
          <TextField
            label="Prompt Title"
            placeholder="e.g., React Component Refactor, Cold Agency Pitch..."
            value={title}
            onChange={setTitle}
            autoFocus
          />

          <div
            className={style({
              display: 'grid',
              gridTemplateColumns: { default: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
              gap: 12,
              alignItems: 'end'
            })}
          >
            {!creatingCategory ? (
              <div className={style({ display: 'flex', alignItems: 'end', gap: 8 })}>
                <Picker
                  label="Category"
                  selectedKey={category}
                  onSelectionChange={(k) => setCategory(String(k))}
                  styles={style({ flexGrow: 1, minWidth: 0 })}
                >
                  {safeCats.map((cat) => (
                    <PickerItem key={cat} id={cat}>
                      {cat}
                    </PickerItem>
                  ))}
                </Picker>
                <ActionButton
                  size="M"
                  aria-label="Create custom category"
                  onPress={() => {
                    setCreatingCategory(true);
                    setNewCategoryName('');
                  }}
                >
                  <Add />
                  <Text>New</Text>
                </ActionButton>
              </div>
            ) : (
              <div className={style({ display: 'flex', alignItems: 'end', gap: 8 })}>
                <TextField
                  label="New Category Name"
                  placeholder="e.g., Client Support, SEO..."
                  value={newCategoryName}
                  onChange={setNewCategoryName}
                  styles={style({ flexGrow: 1, minWidth: 0 })}
                />
                <ActionButton size="M" onPress={() => setCreatingCategory(false)}>
                  <Text>Existing</Text>
                </ActionButton>
              </div>
            )}

            <TextField
              label="Target Model / Tool (Optional)"
              placeholder="Claude 3.7, GPT-4o, Gemini, Midjourney..."
              value={model}
              onChange={setModel}
            />
          </div>

          <TextArea
            label="Prompt Content"
            placeholder="Write your prompt here... Tip: wrap dynamic placeholders like {{topic}} or {{audience}} to fill them quickly when copying."
            value={body}
            onChange={setBody}
            UNSAFE_style={{ minHeight: 200 }}
          />

          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
            <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
              {body.length} chars · ~{approxTokens} tokens
              {varsFound.length > 0 ? ` · ${varsFound.length} variable${varsFound.length === 1 ? '' : 's'} detected` : ''}
            </Text>
            {varsFound.length > 0 && (
              <div className={style({ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' })}>
                {varsFound.slice(0, 5).map((v) => (
                  <Badge key={v} variant="accent" fillStyle="subtle" size="S">
                    {`{{${v}}}`}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div
            className={style({
              display: 'flex',
              alignItems: 'end',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap'
            })}
          >
            <TextField
              label="Tags (Comma-separated, Optional)"
              placeholder="seo, agency, landing-page"
              value={tagsText}
              onChange={setTagsText}
              styles={style({ flexGrow: 1, minWidth: 200 })}
            />
            <Switch isSelected={favorite} onChange={setFavorite}>
              Favorite prompt
            </Switch>
          </div>
        </div>
      </Content>
      <Footer>
        <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button variant="accent" onPress={handleSubmit}>
            {existingPrompt ? 'Save Changes' : 'Save Prompt'}
          </Button>
        </div>
      </Footer>
    </Dialog>
  );
}

function ManageCategoriesDialog({
  categories,
  prompts,
  onAddCategory,
  onRenameCategory,
  onRequestDeleteCategory,
  onClose
}) {
  const [newCat, setNewCat] = useState('');
  const [editingCat, setEditingCat] = useState(null);
  const [renameVal, setRenameVal] = useState('');

  const countByCat = useMemo(() => {
    const map = {};
    for (const p of prompts) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [prompts]);

  const handleAdd = async (e) => {
    e?.preventDefault?.();
    const ok = await onAddCategory(newCat);
    if (ok) setNewCat('');
  };

  return (
    <Dialog size="M" isDismissible>
      <Heading>Manage Prompt Categories</Heading>
      <Content>
        <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
          <form onSubmit={handleAdd} className={style({ display: 'flex', alignItems: 'end', gap: 8 })}>
            <TextField
              label="Add New Category"
              placeholder="e.g., Client Reports, AI Agents, Ads..."
              value={newCat}
              onChange={setNewCat}
              styles={style({ flexGrow: 1 })}
            />
            <Button type="submit" variant="accent" size="M">
              <Add />
              <Text>Add</Text>
            </Button>
          </form>

          <Divider size="S" />

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '[300px]', overflowY: 'auto' })}>
            {categories.map((cat) => {
              const count = countByCat[cat] || 0;
              const isEditing = editingCat === cat;
              return (
                <div
                  key={cat}
                  className={style({
                    padding: 12,
                    borderRadius: 'lg',
                    backgroundColor: 'layer-1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8
                  })}
                >
                  {isEditing ? (
                    <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexGrow: 1 })}>
                      <TextField
                        aria-label={`Rename ${cat}`}
                        value={renameVal}
                        onChange={setRenameVal}
                        styles={style({ flexGrow: 1 })}
                      />
                      <Button
                        variant="accent"
                        size="S"
                        onPress={async () => {
                          const ok = await onRenameCategory(cat, renameVal);
                          if (ok) {
                            setEditingCat(null);
                            setRenameVal('');
                          }
                        }}
                      >
                        Save
                      </Button>
                      <ActionButton
                        size="S"
                        onPress={() => {
                          setEditingCat(null);
                          setRenameVal('');
                        }}
                      >
                        Cancel
                      </ActionButton>
                    </div>
                  ) : (
                    <>
                      <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                        <Folder />
                        <Text styles={style({ font: 'body-sm', fontWeight: 'medium', truncate: true })}>{cat}</Text>
                        <Badge variant="neutral" fillStyle="subtle" size="S">
                          {count}
                        </Badge>
                      </div>
                      <div className={style({ display: 'flex', alignItems: 'center', gap: 4 })}>
                        <ActionButton
                          isQuiet
                          size="S"
                          aria-label={`Rename category ${cat}`}
                          onPress={() => {
                            setEditingCat(cat);
                            setRenameVal(cat);
                          }}
                        >
                          <Edit />
                        </ActionButton>
                        <ActionButton
                          isQuiet
                          size="S"
                          aria-label={`Delete category ${cat}`}
                          isDisabled={categories.length <= 1}
                          onPress={() => onRequestDeleteCategory(cat, count)}
                        >
                          <Delete />
                        </ActionButton>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Content>
      <Footer>
        <Button variant="secondary" onPress={onClose}>
          Done
        </Button>
      </Footer>
    </Dialog>
  );
}

function FillVariablesDialog({ prompt, onClose, onCopyFilled }) {
  const vars = useMemo(() => extractPromptVariables(prompt?.body), [prompt]);
  const [values, setValues] = useState({});

  const rendered = useMemo(() => {
    return String(prompt?.body || '').replace(/\{\{\s*([a-zA-Z0-9_-]+)\s*\}\}/g, (orig, key) => {
      const val = values[key];
      return val && val.trim() ? val.trim() : orig;
    });
  }, [prompt, values]);

  return (
    <Dialog size="M" isDismissible>
      <Heading>Fill Variables — {prompt?.title}</Heading>
      <Content>
        <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
          {vars.map((v) => (
            <TextField
              key={v}
              label={`{{${v}}}`}
              placeholder={`Enter ${v.replace(/[_-]+/g, ' ')}...`}
              value={values[v] || ''}
              onChange={(val) => setValues((prev) => ({ ...prev, [v]: val }))}
            />
          ))}
          <Text styles={style({ font: 'detail', color: 'neutral-subdued', fontWeight: 'bold' })}>
            Preview
          </Text>
          <div
            className={style({
              padding: 12,
              borderRadius: 'lg',
              backgroundColor: 'layer-1',
              maxHeight: '[180px]',
              overflowY: 'auto'
            })}
          >
            <Text styles={style({ font: 'body-xs' })} UNSAFE_style={{ whiteSpace: 'pre-wrap' }}>
              {rendered}
            </Text>
          </div>
        </div>
      </Content>
      <Footer>
        <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button
            variant="accent"
            onPress={() => {
              onCopyFilled(rendered);
              onClose();
            }}
          >
            <Copy />
            <Text>Copy Prompt</Text>
          </Button>
        </div>
      </Footer>
    </Dialog>
  );
}

export function PromptsWidget({ state, onUpdateState, showToast }) {
  const prompts = state.prompts || [];
  const rawCategories = state.promptCategories;
  const categories = useMemo(() => {
    const base = Array.isArray(rawCategories) && rawCategories.length > 0 ? rawCategories : DEFAULT_PROMPT_CATEGORIES;
    const set = new Set(base);
    for (const p of prompts) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [rawCategories, prompts]);

  const { confirmDialog, requestDelete } = useConfirmDelete();
  const [activeCategory, setActiveCategory] = useState('all'); // 'all' | 'favorites' | <catName>
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'most-used' | 'alpha'
  const [editingPrompt, setEditingPrompt] = useState(undefined); // undefined closed, null new, obj edit
  const [manageCatsOpen, setManageCatsOpen] = useState(false);
  const [fillPrompt, setFillPrompt] = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCategory, setBulkCategory] = useState(categories[0] || DEFAULT_PROMPT_CATEGORIES[0]);

  const countsByCategory = useMemo(() => {
    const map = {};
    for (const p of prompts) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [prompts]);

  const favCount = useMemo(() => prompts.filter((p) => p.favorite).length, [prompts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = prompts.filter((p) => {
      if (activeCategory === 'favorites' && !p.favorite) return false;
      if (activeCategory !== 'all' && activeCategory !== 'favorites' && p.category !== activeCategory) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.category} ${p.model || ''} ${(p.tags || []).join(' ')} ${p.body}`.toLowerCase();
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'most-used') {
        const diff = (b.usageCount || 0) - (a.usageCount || 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'alpha') {
        return a.title.localeCompare(b.title);
      }
      if (Boolean(a.favorite) !== Boolean(b.favorite)) return a.favorite ? -1 : 1;
      return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
    });
  }, [prompts, activeCategory, search, sortBy]);

  const selectedPrompts = prompts.filter((p) => selectedIds.includes(p.id));

  const savePrompt = async (saved, newCustomCategory) => {
    await onUpdateState((draft) => {
      if (!Array.isArray(draft.promptCategories) || draft.promptCategories.length === 0) {
        draft.promptCategories = [...DEFAULT_PROMPT_CATEGORIES];
      }
      if (newCustomCategory && !draft.promptCategories.includes(newCustomCategory)) {
        draft.promptCategories.push(newCustomCategory);
      }
      if (!draft.promptCategories.includes(saved.category)) {
        draft.promptCategories.push(saved.category);
      }
      if (!Array.isArray(draft.prompts)) draft.prompts = [];
      const idx = draft.prompts.findIndex((p) => p.id === saved.id);
      if (idx >= 0) draft.prompts[idx] = saved;
      else draft.prompts.unshift(saved);
    });
    showToast(editingPrompt ? 'Prompt updated!' : 'Prompt saved!', 'positive');
  };

  const copyPromptText = async (prompt, textOverride = null) => {
    const textToCopy = textOverride ?? prompt.body;
    await navigator.clipboard?.writeText(textToCopy);
    await onUpdateState((draft) => {
      const target = (draft.prompts || []).find((p) => p.id === prompt.id);
      if (target) target.usageCount = (target.usageCount || 0) + 1;
    });
    showToast(`Copied "${prompt.title}"!`, 'positive');
  };

  const toggleFavorite = async (prompt) => {
    await onUpdateState((draft) => {
      const target = (draft.prompts || []).find((p) => p.id === prompt.id);
      if (target) target.favorite = !target.favorite;
    });
  };

  const duplicatePrompt = async (prompt) => {
    await onUpdateState((draft) => {
      if (!Array.isArray(draft.prompts)) draft.prompts = [];
      draft.prompts.unshift({
        ...structuredClone(prompt),
        id: makeId('prm'),
        title: `${prompt.title} (Copy)`,
        usageCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });
    showToast('Prompt duplicated!', 'positive');
  };

  const addCategory = async (rawName) => {
    const trimmed = String(rawName || '').trim();
    if (!trimmed) {
      showToast('Enter a category name.', 'negative');
      return false;
    }
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      showToast('That category already exists.', 'info');
      return false;
    }
    await onUpdateState((draft) => {
      if (!Array.isArray(draft.promptCategories) || draft.promptCategories.length === 0) {
        draft.promptCategories = [...DEFAULT_PROMPT_CATEGORIES];
      }
      draft.promptCategories.push(trimmed);
    });
    showToast(`Added category "${trimmed}"!`, 'positive');
    return true;
  };

  const renameCategory = async (oldName, rawNewName) => {
    const nextName = String(rawNewName || '').trim();
    if (!nextName) {
      showToast('Enter a valid category name.', 'negative');
      return false;
    }
    if (oldName === nextName) return true;
    await onUpdateState((draft) => {
      if (!Array.isArray(draft.promptCategories)) {
        draft.promptCategories = [...DEFAULT_PROMPT_CATEGORIES];
      }
      draft.promptCategories = draft.promptCategories.map((c) => (c === oldName ? nextName : c));
      draft.promptCategories = Array.from(new Set(draft.promptCategories));
      for (const p of draft.prompts || []) {
        if (p.category === oldName) p.category = nextName;
      }
    });
    if (activeCategory === oldName) setActiveCategory(nextName);
    showToast(`Renamed "${oldName}" to "${nextName}"!`, 'positive');
    return true;
  };

  const requestDeleteCategory = (catName, promptCount) => {
    const fallback = categories.find((c) => c !== catName) || 'General';
    requestDelete({
      title: 'Delete Category',
      message:
        promptCount > 0
          ? `Delete category "${catName}"? Its ${promptCount} prompt${promptCount === 1 ? '' : 's'} will automatically move to "${fallback}".`
          : `Delete empty category "${catName}"?`,
      confirmLabel: 'Delete Category',
      onConfirm: async () => {
        await onUpdateState((draft) => {
          draft.promptCategories = (draft.promptCategories || categories).filter((c) => c !== catName);
          if (draft.promptCategories.length === 0) draft.promptCategories = ['General'];
          const nextFallback = draft.promptCategories[0];
          for (const p of draft.prompts || []) {
            if (p.category === catName) p.category = nextFallback;
          }
        });
        if (activeCategory === catName) setActiveCategory('all');
        showToast(`Deleted category "${catName}".`);
      }
    });
  };

  const loadStarterPrompts = async () => {
    await onUpdateState((draft) => {
      if (!Array.isArray(draft.prompts)) draft.prompts = [];
      const existingTitles = new Set(draft.prompts.map((p) => p.title.toLowerCase()));
      for (const sp of [...STARTER_PROMPTS].reverse()) {
        if (!existingTitles.has(sp.title.toLowerCase())) {
          draft.prompts.unshift({
            ...sp,
            id: makeId('prm'),
            usageCount: 0,
            createdAt: Date.now(),
            updatedAt: Date.now()
          });
        }
      }
    });
    showToast('Loaded starter prompts!', 'positive');
  };

  return (
    <article
      aria-label="Prompt Library"
      className={style({
        gridColumnEnd: 'span 12',
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      })}
    >
      {/* Top Header Row */}
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <PromptIcon />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Prompt Library</Text>
          <Badge variant="neutral" fillStyle="subtle">
            {prompts.length}
          </Badge>
          <Badge variant="accent" fillStyle="subtle" size="S">
            {categories.length} categories
          </Badge>
        </div>

        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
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
          <ActionButton size="S" onPress={() => setManageCatsOpen(true)}>
            <Folder />
            <Text>Categories</Text>
          </ActionButton>
          <Button variant="accent" size="S" onPress={() => setEditingPrompt(null)}>
            <Add />
            <Text>New Prompt</Text>
          </Button>
        </div>
      </div>

      {/* Category Pills Filter Bar */}
      <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
        <Button
          size="S"
          variant={activeCategory === 'all' ? 'accent' : 'secondary'}
          fillStyle={activeCategory === 'all' ? 'fill' : 'outline'}
          onPress={() => setActiveCategory('all')}
        >
          <Text>All ({prompts.length})</Text>
        </Button>

        <Button
          size="S"
          variant={activeCategory === 'favorites' ? 'accent' : 'secondary'}
          fillStyle={activeCategory === 'favorites' ? 'fill' : 'outline'}
          onPress={() => setActiveCategory('favorites')}
        >
          <StarFilled />
          <Text>Favorites ({favCount})</Text>
        </Button>

        {categories.map((cat) => {
          const active = activeCategory === cat;
          const cnt = countsByCategory[cat] || 0;
          return (
            <Button
              key={cat}
              size="S"
              variant={active ? 'accent' : 'secondary'}
              fillStyle={active ? 'fill' : 'outline'}
              onPress={() => setActiveCategory(cat)}
            >
              <Text>
                {cat}
                {cnt > 0 ? ` (${cnt})` : ''}
              </Text>
            </Button>
          );
        })}
      </div>

      {/* Search & Sort Controls */}
      <div className={style({ display: 'flex', alignItems: 'end', gap: 12, flexWrap: 'wrap' })}>
        <SearchField
          aria-label="Search prompts"
          placeholder="Search prompts by title, body, tags, or model..."
          value={search}
          onChange={setSearch}
          styles={style({ flexGrow: 1, minWidth: 220 })}
        />
        <Picker
          aria-label="Sort prompts"
          selectedKey={sortBy}
          onSelectionChange={(k) => setSortBy(String(k))}
          styles={style({ width: 180 })}
        >
          <PickerItem id="recent">Favorites &amp; Recent</PickerItem>
          <PickerItem id="most-used">Most Used</PickerItem>
          <PickerItem id="alpha">Title (A–Z)</PickerItem>
        </Picker>
      </div>

      {selectMode && (
        <BulkActionBar
          totalCount={filtered.length}
          selectedIds={selectedIds}
          onSelectAll={() => setSelectedIds(filtered.map((p) => p.id))}
          onClearSelection={() => setSelectedIds([])}
          onExitSelectMode={() => {
            setSelectMode(false);
            setSelectedIds([]);
          }}
          onExportCsv={() => {
            exportItemsCsv(
              'prompts-export.csv',
              [
                { header: 'Title', accessor: 'title' },
                { header: 'Category', accessor: 'category' },
                { header: 'Model', accessor: 'model' },
                { header: 'Tags', accessor: (p) => (p.tags || []).join(', ') },
                { header: 'Prompt', accessor: 'body' }
              ],
              selectedPrompts
            );
            showToast(`Exported ${selectedPrompts.length} prompts as CSV!`, 'positive');
          }}
          onExportJson={() => {
            exportItemsJson('prompts-export.json', selectedPrompts);
            showToast(`Exported ${selectedPrompts.length} prompts as JSON!`, 'positive');
          }}
          onDeleteSelected={async () => {
            await onUpdateState((draft) => {
              draft.prompts = (draft.prompts || []).filter((p) => !selectedIds.includes(p.id));
            });
            showToast(`Deleted ${selectedIds.length} prompts.`);
            setSelectedIds([]);
          }}
          extraActions={
            <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
              <Picker
                aria-label="Target category for selected prompts"
                selectedKey={categories.includes(bulkCategory) ? bulkCategory : categories[0]}
                onSelectionChange={(k) => setBulkCategory(String(k))}
                styles={style({ width: 150 })}
              >
                {categories.map((cat) => (
                  <PickerItem key={cat} id={cat}>
                    {cat}
                  </PickerItem>
                ))}
              </Picker>
              <ActionButton
                size="S"
                isDisabled={selectedIds.length === 0}
                onPress={async () => {
                  const targetCat = categories.includes(bulkCategory) ? bulkCategory : categories[0];
                  await onUpdateState((draft) => {
                    for (const p of draft.prompts || []) {
                      if (selectedIds.includes(p.id)) {
                        p.category = targetCat;
                        p.updatedAt = Date.now();
                      }
                    }
                  });
                  showToast(`Moved ${selectedIds.length} prompts to "${targetCat}"!`, 'positive');
                }}
              >
                <Text>Move</Text>
              </ActionButton>
            </div>
          }
        />
      )}

      {/* Prompts Grid */}
      {filtered.length === 0 ? (
        <div
          className={style({
            padding: 28,
            borderRadius: 'lg',
            backgroundColor: 'layer-1',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12
          })}
        >
          <PromptIcon />
          <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
            {prompts.length === 0 ? 'Save Your Reusable AI Prompts' : 'No Prompts Match This Filter'}
          </Text>
          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
            {prompts.length === 0
              ? 'Save coding, marketing, design, or sales prompts organized into your own custom categories for 1-click reuse.'
              : 'Try switching categories, clearing your search query, or creating a new prompt here.'}
          </Text>
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' })}>
            <Button variant="accent" size="S" onPress={() => setEditingPrompt(null)}>
              <Add />
              <Text>New Prompt</Text>
            </Button>
            {prompts.length === 0 && (
              <ActionButton size="S" onPress={loadStarterPrompts}>
                <MagicWand />
                <Text>Load Starter Pack</Text>
              </ActionButton>
            )}
          </div>
        </div>
      ) : (
        <div
          className={style({
            display: 'grid',
            gridTemplateColumns: { default: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
            gap: 12
          })}
        >
          {filtered.map((p) => {
            const isSelected = selectedIds.includes(p.id);
            const vars = extractPromptVariables(p.body);
            return (
              <div
                key={p.id}
                className={style({
                  padding: 16,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1',
                  borderWidth: 1,
                  borderStyle: 'solid',
                  borderColor: 'gray-200',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                  minWidth: 0
                })}
              >
                <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 })}>
                  <div className={style({ display: 'flex', alignItems: 'start', justifyContent: 'space-between', gap: 8 })}>
                    <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                      {selectMode && (
                        <Checkbox
                          aria-label={`Select ${p.title}`}
                          isSelected={isSelected}
                          onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, p.id))}
                        />
                      )}
                      <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>
                        {p.title}
                      </Text>
                    </div>

                    <ActionButton
                      isQuiet
                      size="S"
                      aria-label={p.favorite ? `Unfavorite ${p.title}` : `Favorite ${p.title}`}
                      onPress={() => toggleFavorite(p)}
                    >
                      {p.favorite ? <StarFilled /> : <Star />}
                    </ActionButton>
                  </div>

                  {/* Badges Row */}
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                    <Badge variant="accent" fillStyle="subtle" size="S">
                      {p.category || 'General'}
                    </Badge>
                    {p.model && (
                      <Badge variant="neutral" fillStyle="subtle" size="S">
                        {p.model}
                      </Badge>
                    )}
                    {vars.length > 0 && (
                      <Badge variant="notice" fillStyle="subtle" size="S">
                        {vars.length} var{vars.length === 1 ? '' : 's'}
                      </Badge>
                    )}
                    {(p.usageCount || 0) > 0 && (
                      <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                        Used {p.usageCount}×
                      </Text>
                    )}
                  </div>

                  {/* Prompt Preview Body */}
                  <div
                    className={style({
                      padding: 12,
                      borderRadius: 'default',
                      backgroundColor: 'layer-2',
                      borderWidth: 1,
                      borderStyle: 'solid',
                      borderColor: 'gray-200'
                    })}
                  >
                    <Text
                      styles={style({ font: 'body-xs', color: 'neutral' })}
                      UNSAFE_style={{
                        whiteSpace: 'pre-wrap',
                        display: '-webkit-box',
                        WebkitLineClamp: 4,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                        lineHeight: 1.45
                      }}
                    >
                      {p.body}
                    </Text>
                  </div>

                  {/* Optional Tags */}
                  {Array.isArray(p.tags) && p.tags.length > 0 && (
                    <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                      {p.tags.slice(0, 6).map((tag) => (
                        <Text key={tag} styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                          #{tag}
                        </Text>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer Action Row */}
                <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                    <Button variant="accent" size="S" onPress={() => copyPromptText(p)}>
                      <Copy />
                      <Text>Copy Prompt</Text>
                    </Button>
                    {vars.length > 0 && (
                      <ActionButton size="S" onPress={() => setFillPrompt(p)}>
                        <MagicWand />
                        <Text>Fill &amp; Copy</Text>
                      </ActionButton>
                    )}
                  </div>

                  <div className={style({ display: 'flex', alignItems: 'center', gap: 4 })}>
                    <ActionButton
                      isQuiet
                      size="S"
                      aria-label={`Edit prompt ${p.title}`}
                      onPress={() => setEditingPrompt(p)}
                    >
                      <Edit />
                    </ActionButton>
                    <ActionButton
                      isQuiet
                      size="S"
                      aria-label={`Duplicate prompt ${p.title}`}
                      onPress={() => duplicatePrompt(p)}
                    >
                      <Duplicate />
                    </ActionButton>
                    <ActionButton
                      isQuiet
                      size="S"
                      aria-label={`Delete prompt ${p.title}`}
                      onPress={() =>
                        requestDelete({
                          title: 'Delete Prompt',
                          message: `Are you sure you want to delete "${p.title}"?`,
                          confirmLabel: 'Delete Prompt',
                          onConfirm: async () => {
                            await onUpdateState((draft) => {
                              draft.prompts = (draft.prompts || []).filter((x) => x.id !== p.id);
                            });
                            showToast(`Deleted "${p.title}".`);
                          }
                        })
                      }
                    >
                      <Delete />
                    </ActionButton>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Editor Modal */}
      <DialogContainer onDismiss={() => setEditingPrompt(undefined)}>
        {editingPrompt !== undefined && (
          <PromptEditorDialog
            existingPrompt={editingPrompt}
            categories={categories}
            onClose={() => setEditingPrompt(undefined)}
            onSave={savePrompt}
            showToast={showToast}
          />
        )}
      </DialogContainer>

      {/* Manage Categories Modal */}
      <DialogContainer onDismiss={() => setManageCatsOpen(false)}>
        {manageCatsOpen && (
          <ManageCategoriesDialog
            categories={categories}
            prompts={prompts}
            onAddCategory={addCategory}
            onRenameCategory={renameCategory}
            onRequestDeleteCategory={requestDeleteCategory}
            onClose={() => setManageCatsOpen(false)}
          />
        )}
      </DialogContainer>

      {/* Fill Variables & Copy Modal */}
      <DialogContainer onDismiss={() => setFillPrompt(null)}>
        {fillPrompt && (
          <FillVariablesDialog
            prompt={fillPrompt}
            onClose={() => setFillPrompt(null)}
            onCopyFilled={(filledText) => copyPromptText(fillPrompt, filledText)}
          />
        )}
      </DialogContainer>

      {confirmDialog}
    </article>
  );
}
