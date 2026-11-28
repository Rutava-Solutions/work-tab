import React from 'react';
import {
  Badge,
  Button,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Footer,
  Heading,
  Text
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Briefcase from '@react-spectrum/s2/icons/Briefcase';
import DevicePhone from '@react-spectrum/s2/icons/DevicePhone';
import Email from '@react-spectrum/s2/icons/Email';
import GlobeGrid from '@react-spectrum/s2/icons/GlobeGrid';
import LinkIcon from '@react-spectrum/s2/icons/Link';
import Settings from '@react-spectrum/s2/icons/Settings';
import UserAvatar from '@react-spectrum/s2/icons/UserAvatar';
import { Avatar } from './Avatar.jsx';

export function ProfileCardModal({ isOpen, state, onClose, onOpenSettings, onOpenCardStudio, onOpenBizVault }) {
  const name = state.profile?.name || 'Friend';
  const email = state.profile?.email || 'No email added yet';
  const phone = state.profile?.phone || '';
  const tagline = state.profile?.tagline || 'Ready to build awesome things';
  const company = state.business?.companyName;
  const role = state.business?.role;
  const website = state.business?.website;

  return (
    <DialogContainer onDismiss={onClose}>
      {isOpen && (
        <Dialog size="M" isDismissible>
          <Heading>Profile Card</Heading>
          <Content>
            <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
              <div
                className={style({
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: 16,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1'
                })}
              >
                <Avatar profile={state.profile} size={80} />
                <div className={style({ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 })}>
                  <Text styles={style({ font: 'heading', fontWeight: 'bold' })}>{name}</Text>
                  {(role || company) && (
                    <div>
                      <Badge variant="accent" fillStyle="subtle">
                        <Briefcase />
                        <Text>{[role, company].filter(Boolean).join(' · ')}</Text>
                      </Badge>
                    </div>
                  )}
                  <Text styles={style({ font: 'body-sm', color: 'neutral-subdued', marginTop: 4 })}>{tagline}</Text>
                </div>
              </div>

              <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                  <Email styles={style({ size: 16 })} />
                  <Text styles={style({ font: 'body', color: 'body' })}>{email}</Text>
                </div>
                {phone && (
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                    <DevicePhone styles={style({ size: 16 })} />
                    <Text styles={style({ font: 'body', color: 'body' })}>{phone}</Text>
                  </div>
                )}
                {website && (
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                    <GlobeGrid styles={style({ size: 16 })} />
                    <Text styles={style({ font: 'body', color: 'body' })}>{website}</Text>
                  </div>
                )}
              </div>

              <Divider size="S" />

              <div className={style({ display: 'flex', flexWrap: 'wrap', gap: 8 })}>
                <Button
                  variant="accent"
                  size="S"
                  onPress={() => {
                    onClose();
                    onOpenCardStudio();
                  }}
                >
                  <UserAvatar />
                  <Text>Business Card &amp; vCard</Text>
                </Button>
                <Button
                  variant="secondary"
                  size="S"
                  onPress={() => {
                    onClose();
                    onOpenBizVault();
                  }}
                >
                  <LinkIcon />
                  <Text>Business Links</Text>
                </Button>
                <Button
                  variant="secondary"
                  fillStyle="outline"
                  size="S"
                  onPress={() => {
                    onClose();
                    onOpenSettings('profile');
                  }}
                >
                  <Settings />
                  <Text>Edit Profile &amp; Settings</Text>
                </Button>
              </div>
            </div>
          </Content>
          <Footer>
            <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
              <Button variant="secondary" onPress={onClose}>
                Close
              </Button>
            </div>
          </Footer>
        </Dialog>
      )}
    </DialogContainer>
  );
}
