import React, { useState } from 'react';
import { ActionButton, Badge, Button, Checkbox, Link, Text, ToggleButton } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Copy from '@react-spectrum/s2/icons/Copy';
import LinkIcon from '@react-spectrum/s2/icons/Link';
import ListMultiSelect from '@react-spectrum/s2/icons/ListMultiSelect';
import Share from '@react-spectrum/s2/icons/Share';
import StarFilled from '@react-spectrum/s2/icons/StarFilled';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { buildShareBlurb } from '../utils/vcard.js';

/**
 * Full-width single-row Quick Links section with Bulk Selection, Export, Pinning & Deletion.
 */
export function LinksWidget({ state, onUpdateState, onOpenAddLink, showToast }) {
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const links = state.business?.links || [];
  const selectedLinks = links.filter((l) => selectedIds.includes(l.id));

  return (
    <article
      aria-label="Links row"
      className={style({
        gridColumnEnd: 'span 12',
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        paddingX: 20,
        paddingY: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      })}
    >
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <LinkIcon />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Quick Links</Text>
          <Badge variant="neutral" fillStyle="subtle" size="S">
            {links.length}
          </Badge>
        </div>

        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          {links.length > 0 && (
            <>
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
              <Button
                variant="secondary"
                fillStyle="outline"
                size="S"
                onPress={() => {
                  navigator.clipboard?.writeText(buildShareBlurb(state));
                  showToast('Copied bio & all links!', 'positive');
                }}
              >
                <Share />
                <Text>Copy Share Kit</Text>
              </Button>
            </>
          )}
          <Button variant="accent" size="S" onPress={onOpenAddLink}>
            <Add />
            <Text>Add Link</Text>
          </Button>
        </div>
      </div>

      {selectMode && (
        <BulkActionBar
          totalCount={links.length}
          selectedIds={selectedIds}
          onSelectAll={() => setSelectedIds(links.map((l) => l.id))}
          onClearSelection={() => setSelectedIds([])}
          onExitSelectMode={() => {
            setSelectMode(false);
            setSelectedIds([]);
          }}
          onExportCsv={() => {
            exportItemsCsv(
              'links-export.csv',
              [
                { header: 'Label', accessor: 'label' },
                { header: 'Category', accessor: 'category' },
                { header: 'URL', accessor: 'url' },
                { header: 'Pinned', accessor: (l) => (l.pinned ? 'Yes' : 'No') }
              ],
              selectedLinks
            );
            showToast(`Exported ${selectedLinks.length} links as CSV!`, 'positive');
          }}
          onExportJson={() => {
            exportItemsJson('links-export.json', selectedLinks);
            showToast(`Exported ${selectedLinks.length} links as JSON!`, 'positive');
          }}
          onDeleteSelected={async () => {
            await onUpdateState((draft) => {
              draft.business.links = draft.business.links.filter((l) => !selectedIds.includes(l.id));
            });
            showToast(`Deleted ${selectedIds.length} links.`);
            setSelectedIds([]);
          }}
          extraActions={
            <ActionButton
              size="S"
              isDisabled={selectedIds.length === 0}
              onPress={() => {
                navigator.clipboard?.writeText(selectedLinks.map((l) => `${l.label}: ${l.url}`).join('\n'));
                showToast(`Copied ${selectedLinks.length} links!`, 'positive');
              }}
            >
              <Copy />
              <Text>Copy URLs</Text>
            </ActionButton>
          }
        />
      )}

      {links.length === 0 ? (
        <div
          className={style({
            paddingX: 16,
            paddingY: 12,
            borderRadius: 'lg',
            backgroundColor: 'layer-1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          })}
        >
          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
            Store your website, LinkedIn, Calendly, payment, and social links here for 1-click open or copy.
          </Text>
          <ActionButton size="S" onPress={onOpenAddLink}>
            <Add />
            <Text>Add your first link</Text>
          </ActionButton>
        </div>
      ) : (
        <div
          className={style({
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 8,
            maxHeight: '[136px]',
            overflowY: 'auto'
          })}
        >
          {links.map((l) => (
            <div
              key={l.id}
              className={style({
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                paddingX: 12,
                paddingY: 8,
                borderRadius: 'lg',
                backgroundColor: 'layer-1',
                minWidth: 0
              })}
            >
              <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 })}>
                {selectMode && (
                  <Checkbox
                    aria-label={`Select ${l.label}`}
                    isSelected={selectedIds.includes(l.id)}
                    onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, l.id))}
                  />
                )}
                <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 })}>
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 4 })}>
                    {l.pinned && <StarFilled />}
                    <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>{l.label}</Text>
                  </div>
                  <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>{l.url}</Text>
                </div>
              </div>
              <div className={style({ display: 'flex', gap: 4, alignItems: 'center', flexShrink: 0 })}>
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label={`Copy ${l.label} URL`}
                  onPress={() => {
                    navigator.clipboard?.writeText(l.url);
                    showToast(`Copied ${l.label}!`, 'positive');
                  }}
                >
                  <Copy />
                </ActionButton>
                <Link href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${l.label}`}>
                  <LinkIcon />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
