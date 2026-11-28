import React from 'react';
import { ActionButton, Button, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Briefcase from '@react-spectrum/s2/icons/Briefcase';
import Download from '@react-spectrum/s2/icons/Download';
import Edit from '@react-spectrum/s2/icons/Edit';
import ImageIcon from '@react-spectrum/s2/icons/Image';
import Print from '@react-spectrum/s2/icons/Print';
import User from '@react-spectrum/s2/icons/User';
import UserAvatar from '@react-spectrum/s2/icons/UserAvatar';
import { CardFace } from '../components/CardFace.jsx';
import {
  buildVCardString,
  downloadTextFile,
  exportBusinessCardPdf,
  exportBusinessCardPng
} from '../utils/vcard.js';

/**
 * Dual showcase displaying both Personal and Business cards in their actual visual
 * card design (matching Card Studio), with instant .vcf and edit actions underneath each.
 */
export function IdentityCardsWidget({
  state,
  onEditProfile,
  onEditBizInfo,
  onOpenFullProfile,
  onOpenCardStudio,
  showToast
}) {
  const safeName = (state.profile?.name || 'contact').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <article
      aria-label="Personal and business cards"
      className={style({
        gridColumnEnd: { default: 'span 12', lg: 'span 6' },
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: { default: 12, sm: 16 },
        display: 'grid',
        gridTemplateColumns: '[repeat(auto-fit, minmax(min(100%, 260px), 1fr))]',
        gap: 16,
        alignItems: 'stretch'
      })}
    >
      {/* Person-Specific Visual Card */}
      <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 })}>
        <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
            <User />
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Personal Card</Text>
          </div>
          <div className={style({ display: 'flex', gap: 4 })}>
            <ActionButton isQuiet size="S" aria-label="Edit personal profile" onPress={onEditProfile}>
              <Edit />
              <Text>Edit</Text>
            </ActionButton>
            <ActionButton
              size="S"
              onPress={() => {
                downloadTextFile(`${safeName}-personal.vcf`, buildVCardString(state, { compact: false, cardType: 'personal' }));
                showToast('Personal vCard (.vcf) downloaded!', 'positive');
              }}
            >
              <Download />
              <Text>.vcf</Text>
            </ActionButton>
          </div>
        </div>

        <div style={{ flex: 1, minHeight: 164 }}>
          <CardFace state={state} cardType="personal" styleId="sleek-dark" compact />
        </div>

        <div className={style({ display: 'flex', gap: 8 })}>
          <Button
            variant="secondary"
            size="S"
            styles={style({ flexGrow: 1 })}
            onPress={() => onOpenCardStudio('personal')}
          >
            <UserAvatar />
            <Text>Personal Studio</Text>
          </Button>
          <Button variant="secondary" fillStyle="outline" size="S" onPress={onOpenFullProfile}>
            Details
          </Button>
        </div>
      </div>

      {/* Business-Specific Visual Card */}
      <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 })}>
        <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
            <Briefcase />
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Business Card</Text>
          </div>
          <div className={style({ display: 'flex', gap: 4 })}>
            <ActionButton isQuiet size="S" aria-label="Edit business info" onPress={onEditBizInfo}>
              <Edit />
            </ActionButton>
            <ActionButton
              isQuiet
              size="S"
              aria-label="Open Business Card Studio"
              onPress={() => onOpenCardStudio('business')}
            >
              <UserAvatar />
              <Text>Studio</Text>
            </ActionButton>
            <ActionButton
              size="S"
              onPress={() => {
                downloadTextFile(`${safeName}-business.vcf`, buildVCardString(state, { compact: false, cardType: 'business' }));
                showToast('Business vCard (.vcf) downloaded!', 'positive');
              }}
            >
              <Download />
              <Text>.vcf</Text>
            </ActionButton>
          </div>
        </div>

        <div style={{ flex: 1, minHeight: 164 }}>
          <CardFace state={state} cardType="business" compact />
        </div>

        <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 })}>
          <Button
            variant="accent"
            size="S"
            aria-label="Download business card image"
            onPress={async () => {
              await exportBusinessCardPng(state, { side: 'front', cardType: 'business' });
              showToast('Business card image (PNG) downloaded!', 'positive');
            }}
          >
            <ImageIcon />
            <Text>Download Image</Text>
          </Button>
          <Button
            variant="secondary"
            fillStyle="outline"
            size="S"
            aria-label="Download business card PDF"
            onPress={async () => {
              await exportBusinessCardPdf(state, { cardType: 'business' });
              showToast('Print dialog opened — Save as PDF!', 'info');
            }}
          >
            <Print />
            <Text>Download PDF</Text>
          </Button>
        </div>
      </div>
    </article>
  );
}
