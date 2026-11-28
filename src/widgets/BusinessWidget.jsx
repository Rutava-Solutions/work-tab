import React from 'react';
import { ActionButton, Avatar as S2Avatar, Button, ButtonGroup, Link, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Briefcase from '@react-spectrum/s2/icons/Briefcase';
import Copy from '@react-spectrum/s2/icons/Copy';
import Download from '@react-spectrum/s2/icons/Download';
import Edit from '@react-spectrum/s2/icons/Edit';
import LinkIcon from '@react-spectrum/s2/icons/Link';
import StarFilled from '@react-spectrum/s2/icons/StarFilled';
import UserAvatar from '@react-spectrum/s2/icons/UserAvatar';
import { buildShareBlurb, buildVCardString, downloadTextFile } from '../utils/vcard.js';

export function BusinessWidget({
  state,
  onOpenBizInfo,
  onOpenAddLink,
  onOpenCardStudio,
  showToast
}) {
  const biz = state.business || {};
  const links = biz.links || [];
  const company = biz.companyName || 'Your Business Hub';
  const role = biz.role || 'Add company info & ready-to-share links';
  const safeName = (state.profile?.name || 'contact').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <article
      aria-label="Business info and quick share"
      className={style({
        gridColumnEnd: { default: 'span 12', md: 'span 7', lg: 'span 8' },
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 16
      })}
    >
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <Briefcase />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Business &amp; Share Kit</Text>
        </div>

        <ButtonGroup>
          <Button
            variant="accent"
            size="S"
            onPress={() => {
              downloadTextFile(`${safeName}.vcf`, buildVCardString(state, { compact: false }));
              showToast('vCard (.vcf) downloaded!', 'positive');
            }}
          >
            <Download />
            <Text>Download .vcf</Text>
          </Button>
          <Button
            variant="secondary"
            size="S"
            onPress={() => {
              navigator.clipboard?.writeText(buildShareBlurb(state));
              showToast('Copied business info & all links!', 'positive');
            }}
          >
            <Copy />
            <Text>Copy Share Kit</Text>
          </Button>
          <Button variant="secondary" size="S" onPress={onOpenCardStudio}>
            <UserAvatar />
            <Text>Card Studio</Text>
          </Button>
          <ActionButton size="S" onPress={onOpenAddLink}>
            <Add />
            <Text>Add Link</Text>
          </ActionButton>
          <ActionButton size="S" onPress={onOpenBizInfo}>
            <Edit />
            <Text>Edit Info</Text>
          </ActionButton>
        </ButtonGroup>
      </div>

      <div
        className={style({
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: 12,
          borderRadius: 'lg',
          backgroundColor: 'layer-1'
        })}
      >
        {biz.logoDataUrl ? (
          <S2Avatar src={biz.logoDataUrl} alt="Logo" size={44} />
        ) : (
          <div
            className={style({
              width: 44,
              height: 44,
              borderRadius: 'lg',
              backgroundColor: 'accent-subtle',
              color: 'accent-1100',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              font: 'title-sm',
              fontWeight: 'bold',
              flexShrink: 0
            })}
          >
            {(biz.companyName || state.profile?.name || 'B').slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 })}>
          <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>{company}</Text>
          <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>
            {[role, biz.phone, biz.businessEmail].filter(Boolean).join(' · ') || 'No contact details added yet'}
          </Text>
        </div>
        {biz.website && (
          <ActionButton
            isQuiet
            size="S"
            aria-label="Copy business website"
            onPress={() => {
              navigator.clipboard?.writeText(biz.website);
              showToast('Website copied!', 'positive');
            }}
          >
            <Copy />
            <Text>{biz.website.replace(/^https?:\/\//, '')}</Text>
          </ActionButton>
        )}
      </div>

      <div
        className={style({
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
          gap: 8,
          maxHeight: '[180px]',
          overflowY: 'auto'
        })}
      >
        {links.length === 0 ? (
          <div
            className={style({
              gridColumnEnd: 'span 2',
              padding: 16,
              borderRadius: 'lg',
              backgroundColor: 'layer-1',
              textAlign: 'center'
            })}
          >
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              Store your website, LinkedIn, Calendly, payment, and social links for 1-click sharing.
            </Text>
          </div>
        ) : (
          links.map((l) => (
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
                backgroundColor: 'layer-1'
              })}
            >
              <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 })}>
                <div className={style({ display: 'flex', alignItems: 'center', gap: 4 })}>
                  {l.pinned && <StarFilled />}
                  <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>{l.label}</Text>
                </div>
                <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>{l.url}</Text>
              </div>
              <div className={style({ display: 'flex', gap: 4, alignItems: 'center' })}>
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label={`Copy ${l.label} URL`}
                  onPress={() => {
                    navigator.clipboard?.writeText(l.url);
                    showToast('Link copied!', 'positive');
                  }}
                >
                  <Copy />
                </ActionButton>
                <Link href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${l.label}`}>
                  <LinkIcon />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </article>
  );
}
