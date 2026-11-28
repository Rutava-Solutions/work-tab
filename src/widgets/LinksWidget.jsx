import React from 'react';
import { ActionButton, Badge, Button, Link, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Copy from '@react-spectrum/s2/icons/Copy';
import LinkIcon from '@react-spectrum/s2/icons/Link';
import Share from '@react-spectrum/s2/icons/Share';
import StarFilled from '@react-spectrum/s2/icons/StarFilled';
import { buildShareBlurb } from '../utils/vcard.js';

/**
 * Full-width single-row Quick Links section so saved URLs stay fast to scan, copy,
 * or launch without crowding identity cards or pushing down tasks below.
 */
export function LinksWidget({ state, onOpenAddLink, showToast }) {
  const links = state.business?.links || [];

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
          )}
          <Button variant="accent" size="S" onPress={onOpenAddLink}>
            <Add />
            <Text>Add Link</Text>
          </Button>
        </div>
      </div>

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
              <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 })}>
                <div className={style({ display: 'flex', alignItems: 'center', gap: 4 })}>
                  {l.pinned && <StarFilled />}
                  <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>{l.label}</Text>
                </div>
                <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>{l.url}</Text>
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
