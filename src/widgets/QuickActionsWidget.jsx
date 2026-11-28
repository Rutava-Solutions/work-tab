import React from 'react';
import { ActionButton, Badge, Button, Divider, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Copy from '@react-spectrum/s2/icons/Copy';
import Download from '@react-spectrum/s2/icons/Download';
import Edit from '@react-spectrum/s2/icons/Edit';
import RocketQuickActions from '@react-spectrum/s2/icons/RocketQuickActions';
import Share from '@react-spectrum/s2/icons/Share';
import User from '@react-spectrum/s2/icons/User';
import UserAvatar from '@react-spectrum/s2/icons/UserAvatar';
import { buildShareBlurb, buildVCardString, downloadTextFile } from '../utils/vcard.js';

export function QuickActionsWidget({
  state,
  onOpenAddLink,
  onOpenBizInfo,
  onOpenEditProfile,
  onOpenCardStudio,
  showToast
}) {
  const biz = state.business || {};
  const safeName = (state.profile?.name || 'contact').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const contactEmail = biz.businessEmail || state.profile?.email || '';

  return (
    <article
      aria-label="Quick actions"
      className={style({
        gridColumnEnd: { default: 'span 12', lg: 'span 3' },
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 12
      })}
    >
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <RocketQuickActions />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Quick Actions</Text>
        </div>
        <Badge variant="accent" fillStyle="subtle" size="S">
          1-Click
        </Badge>
      </div>

      <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
        <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>SHARE &amp; EXPORT</Text>
        <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 })}>
          <Button
            variant="accent"
            size="S"
            onPress={() => {
              downloadTextFile(`${safeName}.vcf`, buildVCardString(state, { compact: false }));
              showToast('vCard (.vcf) downloaded!', 'positive');
            }}
          >
            <Download />
            <Text>Save .vcf</Text>
          </Button>

          <Button
            variant="secondary"
            size="S"
            onPress={() => {
              navigator.clipboard?.writeText(buildShareBlurb(state));
              showToast('Business intro & links copied!', 'positive');
            }}
          >
            <Share />
            <Text>Share Kit</Text>
          </Button>

          <Button
            variant="secondary"
            fillStyle="outline"
            size="S"
            onPress={() => {
              navigator.clipboard?.writeText(buildVCardString(state, { compact: false }));
              showToast('vCard text copied!', 'positive');
            }}
          >
            <Copy />
            <Text>Copy vCard</Text>
          </Button>

          <Button
            variant="secondary"
            fillStyle="outline"
            size="S"
            isDisabled={!contactEmail}
            onPress={() => {
              if (!contactEmail) return;
              navigator.clipboard?.writeText(contactEmail);
              showToast(`Copied ${contactEmail}`, 'positive');
            }}
          >
            <Copy />
            <Text>Copy Email</Text>
          </Button>
        </div>
      </div>

      <Divider size="S" />

      <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
        <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>MANAGE</Text>
        <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 })}>
          <ActionButton size="S" onPress={onOpenAddLink}>
            <Add />
            <Text>Add Link</Text>
          </ActionButton>
          <ActionButton size="S" onPress={() => onOpenCardStudio('business')}>
            <UserAvatar />
            <Text>Card Studio</Text>
          </ActionButton>
          <ActionButton size="S" onPress={onOpenBizInfo}>
            <Edit />
            <Text>Edit Biz Info</Text>
          </ActionButton>
          <ActionButton size="S" onPress={onOpenEditProfile}>
            <User />
            <Text>Edit Profile</Text>
          </ActionButton>
        </div>
      </div>
    </article>
  );
}
