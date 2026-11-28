import React from 'react';
import { ActionButton, Badge, Button, ButtonGroup, Divider, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Briefcase from '@react-spectrum/s2/icons/Briefcase';
import Edit from '@react-spectrum/s2/icons/Edit';
import Email from '@react-spectrum/s2/icons/Email';
import User from '@react-spectrum/s2/icons/User';
import UserAvatar from '@react-spectrum/s2/icons/UserAvatar';
import { Avatar } from '../components/Avatar.jsx';

export function ProfileCardWidget({ state, onEditProfile, onOpenFullProfile, onOpenCardStudio }) {
  const name = state.profile?.name || 'Set up your name';
  const email = state.profile?.email || 'Add your email in profile settings';
  const tagline = state.profile?.tagline || '';
  const company = state.business?.companyName || '';
  const role = state.business?.role || '';

  return (
    <article
      aria-label="Profile card"
      className={style({
        gridColumnEnd: { default: 'span 12', md: 'span 5', lg: 'span 4' },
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
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <User />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Profile Card</Text>
        </div>
        <ActionButton size="S" onPress={onEditProfile}>
          <Edit />
          <Text>Edit</Text>
        </ActionButton>
      </div>

      <div className={style({ display: 'flex', alignItems: 'center', gap: 16 })}>
        <Avatar profile={state.profile} size={64} />
        <div className={style({ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 })}>
          <Text styles={style({ font: 'heading-sm', fontWeight: 'bold', truncate: true })}>{name}</Text>
          {(role || company) && (
            <div>
              <Badge variant="accent" fillStyle="subtle" size="S">
                <Briefcase />
                <Text>{[role, company].filter(Boolean).join(' · ')}</Text>
              </Badge>
            </div>
          )}
          <div className={style({ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 })}>
            <Email styles={style({ size: 16, flexShrink: 0 })} />
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued', truncate: true })}>{email}</Text>
          </div>
        </div>
      </div>

      {tagline ? (
        <div className={style({ paddingX: 12, paddingY: 8, borderRadius: 'lg', backgroundColor: 'layer-1' })}>
          <Text styles={style({ font: 'body-sm', color: 'body' })}>{tagline}</Text>
        </div>
      ) : (
        <div className={style({ paddingX: 12, paddingY: 8, borderRadius: 'lg', backgroundColor: 'layer-1' })}>
          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
            Add a short bio or role in Profile settings to complete your card.
          </Text>
        </div>
      )}

      <div>
        <Divider size="S" />
        <div className={style({ paddingTop: 12 })}>
          <ButtonGroup>
            <Button variant="accent" size="S" onPress={onOpenCardStudio}>
              <UserAvatar />
              <Text>Card &amp; vCard</Text>
            </Button>
            <Button variant="secondary" fillStyle="outline" size="S" onPress={onOpenFullProfile}>
              View Full Card
            </Button>
          </ButtonGroup>
        </div>
      </div>
    </article>
  );
}
