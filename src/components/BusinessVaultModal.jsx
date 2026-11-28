import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  Content,
  Dialog,
  DialogContainer,
  FileTrigger,
  Footer,
  Heading,
  SegmentedControl,
  SegmentedControlItem,
  Text,
  TextField
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Copy from '@react-spectrum/s2/icons/Copy';
import ImageAdd from '@react-spectrum/s2/icons/ImageAdd';
import LinkIcon from '@react-spectrum/s2/icons/Link';
import UserAvatar from '@react-spectrum/s2/icons/UserAvatar';
import { compressLogoImage } from '../utils/image.js';
import { buildShareBlurb } from '../utils/vcard.js';

export function BusinessVaultModal({
  isOpen,
  state,
  onClose,
  onUpdateState,
  onOpenAddLink,
  onOpenCardStudio,
  showToast
}) {
  const biz = state.business || {};

  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');
  const [bio, setBio] = useState('');
  const [logoShape, setLogoShape] = useState('square');
  const wasOpenRef = useRef(false);

  // Sync saved business info only on dialog open transition so in-progress edits
  // aren't cleared when uploading a logo or toggling logo shape while open.
  useEffect(() => {
    const opening = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!opening) return;
    setCompanyName(biz.companyName || '');
    setRole(biz.role || '');
    setBusinessEmail(biz.businessEmail || '');
    setPhone(biz.phone || '');
    setWebsite(biz.website || '');
    setAddress(biz.address || '');
    setBio(biz.bio || '');
    setLogoShape(biz.logoShape === 'rectangle' ? 'rectangle' : 'square');
  }, [isOpen, biz]);

  const handleLogoFiles = async (files) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressLogoImage(file);
      await onUpdateState((draft) => {
        draft.business.logoDataUrl = dataUrl;
      });
      showToast('Logo updated!', 'positive');
    } catch (err) {
      showToast(err.message || 'Could not load logo', 'negative');
    }
  };

  const handleSaveInfo = async () => {
    await onUpdateState((draft) => {
      draft.business.companyName = companyName.trim();
      draft.business.role = role.trim();
      draft.business.businessEmail = businessEmail.trim();
      draft.business.phone = phone.trim();
      draft.business.website = website.trim();
      draft.business.address = address.trim();
      draft.business.bio = bio.trim();
      draft.business.logoShape = logoShape;
    });
    showToast('Business info saved!', 'positive');
    onClose();
  };

  return (
    <DialogContainer onDismiss={onClose}>
      {isOpen && (
        <Dialog size="L" isDismissible>
          <Heading>Edit Business Info</Heading>
          <Content>
            <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
              <div
                className={style({
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  padding: 12,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1'
                })}
              >
                {biz.logoDataUrl ? (
                  <div
                    style={{
                      width: logoShape === 'rectangle' ? 112 : 48,
                      height: 48,
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.92)',
                      padding: logoShape === 'rectangle' ? '4px 8px' : 0,
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <img
                      src={biz.logoDataUrl}
                      alt="Business Logo"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: logoShape === 'rectangle' ? 'contain' : 'cover',
                        display: 'block'
                      }}
                    />
                  </div>
                ) : (
                  <div
                    style={{ width: logoShape === 'rectangle' ? 112 : 48, height: 48 }}
                    className={style({
                      borderRadius: 'lg',
                      backgroundColor: 'accent-subtle',
                      color: 'accent-1100',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      font: 'title',
                      fontWeight: 'bold',
                      flexShrink: 0
                    })}
                  >
                    {(companyName || 'B').slice(0, 2).toUpperCase()}
                  </div>
                )}

                <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' })}>
                  <FileTrigger acceptedFileTypes={['image/*']} onSelect={handleLogoFiles}>
                    <Button variant="secondary" size="S">
                      <ImageAdd />
                      <Text>Upload Logo</Text>
                    </Button>
                  </FileTrigger>
                  {biz.logoDataUrl && (
                    <Button
                      variant="secondary"
                      fillStyle="outline"
                      size="S"
                      onPress={() =>
                        onUpdateState((draft) => {
                          draft.business.logoDataUrl = '';
                        })
                      }
                    >
                      Remove Logo
                    </Button>
                  )}
                  <SegmentedControl
                    aria-label="Logo shape"
                    selectedKey={logoShape}
                    onSelectionChange={(k) => {
                      const nextShape = String(k);
                      setLogoShape(nextShape);
                      onUpdateState((draft) => {
                        draft.business.logoShape = nextShape;
                      });
                    }}
                  >
                    <SegmentedControlItem id="square">Square</SegmentedControlItem>
                    <SegmentedControlItem id="rectangle">Rectangle</SegmentedControlItem>
                  </SegmentedControl>
                </div>

                <div className={style({ marginStart: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' })}>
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
                  <Button
                    variant="secondary"
                    fillStyle="outline"
                    size="S"
                    onPress={() => {
                      onClose();
                      onOpenAddLink();
                    }}
                  >
                    <LinkIcon />
                    <Text>Manage Links</Text>
                  </Button>
                  <Button
                    variant="secondary"
                    fillStyle="outline"
                    size="S"
                    onPress={() => {
                      onClose();
                      onOpenCardStudio();
                    }}
                  >
                    <UserAvatar />
                    <Text>Card Studio</Text>
                  </Button>
                </div>
              </div>

              <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 })}>
                <TextField
                  label="Business / Brand Name"
                  value={companyName}
                  onChange={setCompanyName}
                  placeholder="Rony Creative Lab"
                />
                <TextField
                  label="Your Role / Title"
                  value={role}
                  onChange={setRole}
                  placeholder="Founder & Product Designer"
                />
                <TextField
                  label="Business Email"
                  type="email"
                  value={businessEmail}
                  onChange={setBusinessEmail}
                  placeholder="hello@yourbrand.com"
                />
                <TextField
                  label="Phone / WhatsApp"
                  type="tel"
                  value={phone}
                  onChange={setPhone}
                  placeholder="+1 555 000 1234"
                />
                <TextField
                  label="Website"
                  type="url"
                  value={website}
                  onChange={setWebsite}
                  placeholder="https://yourbrand.com"
                />
                <TextField
                  label="Location / Address"
                  value={address}
                  onChange={setAddress}
                  placeholder="San Francisco, CA"
                />
              </div>

              <TextField
                label="One-line Elevator Pitch / Bio"
                value={bio}
                onChange={setBio}
                placeholder="We design fast, thoughtful digital products."
              />
            </div>
          </Content>
          <Footer>
            <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
              <Button variant="secondary" onPress={onClose}>
                Cancel
              </Button>
              <Button variant="accent" onPress={handleSaveInfo}>
                Save Business Info
              </Button>
            </div>
          </Footer>
        </Dialog>
      )}
    </DialogContainer>
  );
}
