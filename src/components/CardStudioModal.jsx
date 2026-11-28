import React, { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Content,
  Dialog,
  DialogContainer,
  Footer,
  Heading,
  Picker,
  PickerItem,
  SegmentedControl,
  SegmentedControlItem,
  Text
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Briefcase from '@react-spectrum/s2/icons/Briefcase';
import Copy from '@react-spectrum/s2/icons/Copy';
import Download from '@react-spectrum/s2/icons/Download';
import Edit from '@react-spectrum/s2/icons/Edit';
import GlobeGrid from '@react-spectrum/s2/icons/GlobeGrid';
import Print from '@react-spectrum/s2/icons/Print';
import Refresh from '@react-spectrum/s2/icons/Refresh';
import Share from '@react-spectrum/s2/icons/Share';
import User from '@react-spectrum/s2/icons/User';
import { renderQrSvg } from '../utils/qrcode.js';
import {
  buildShareBlurb,
  buildVCardString,
  downloadTextFile,
  exportBusinessCardPdf,
  exportBusinessCardPng
} from '../utils/vcard.js';
import { CardFace } from './CardFace.jsx';

const CARD_STYLES = [
  { id: 'funky-m3', label: 'Spectrum Blue' },
  { id: 'tonal-light', label: 'Spectrum Light' },
  { id: 'sleek-dark', label: 'Spectrum Darkest' },
  { id: 'pop-lime', label: 'Spectrum Creative' }
];

export function CardStudioModal({
  isOpen,
  state,
  initialCardType = 'business',
  onClose,
  onUpdateState,
  onOpenBizVault,
  onOpenProfileSettings,
  showToast
}) {
  const [cardType, setCardType] = useState(initialCardType);
  const [flipped, setFlipped] = useState(false);
  const [qrMode, setQrMode] = useState('vcard');

  useEffect(() => {
    if (isOpen) {
      setCardType(initialCardType || 'business');
      setFlipped(false);
    }
  }, [isOpen, initialCardType]);

  const biz = state.business || {};
  const name = state.profile?.name || 'Your Name';
  const styleId = biz.cardStyle || 'funky-m3';
  const isPersonal = cardType === 'personal';

  const qrPayload = useMemo(() => {
    if (!isPersonal && qrMode === 'website') {
      return biz.website || biz.links?.[0]?.url || buildVCardString(state, { compact: true, cardType });
    }
    return buildVCardString(state, { compact: true, cardType });
  }, [qrMode, state, biz, isPersonal, cardType]);

  const bigQrSvg = useMemo(() => renderQrSvg(qrPayload, 144), [qrPayload]);
  const activeStyle = isPersonal ? 'sleek-dark' : styleId;

  return (
    <DialogContainer onDismiss={onClose}>
      {isOpen && (
        <Dialog size="L" isDismissible>
          <Heading>Business Card &amp; vCard Studio</Heading>
          <Content>
            <div className={style({ display: 'grid', gridTemplateColumns: '[repeat(auto-fit, minmax(min(100%, 260px), 1fr))]', gap: 20, alignItems: 'start' })}>
              <div className="biz-card-stage">
                <div className={`biz-card-3d ${flipped ? 'flipped' : ''}`}>
                  <CardFace
                    state={state}
                    cardType={cardType}
                    styleId={activeStyle}
                    qrPayloadOverride={qrPayload}
                  />

                  <div className={`biz-card-face biz-card-back style-${activeStyle}`}>
                    <div className="qr-frame" dangerouslySetInnerHTML={{ __html: bigQrSvg }} />
                    <div>
                      <strong style={{ fontSize: 15, display: 'block' }}>
                        {isPersonal ? name : biz.companyName || name}
                      </strong>
                      <span style={{ fontSize: 12, opacity: 0.85 }}>
                        {isPersonal
                          ? 'Scan to save personal vCard'
                          : qrMode === 'vcard'
                            ? 'Scan to save business vCard'
                            : 'Scan to visit website'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' })}>
                  <Button variant="secondary" size="S" onPress={() => setFlipped((f) => !f)}>
                    <Refresh />
                    <Text>Flip Front / Back</Text>
                  </Button>
                  <Button
                    variant="secondary"
                    fillStyle="outline"
                    size="S"
                    onPress={() => {
                      onClose();
                      if (isPersonal && onOpenProfileSettings) onOpenProfileSettings();
                      else onOpenBizVault();
                    }}
                  >
                    <Edit />
                    <Text>{isPersonal ? 'Edit Profile' : 'Edit Biz Details'}</Text>
                  </Button>
                </div>
              </div>

              <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
                <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                  <Text styles={style({ font: 'ui-sm', color: 'neutral-subdued' })}>Card Design</Text>
                  <SegmentedControl
                    aria-label="Card Type"
                    selectedKey={cardType}
                    onSelectionChange={(k) => setCardType(String(k))}
                  >
                    <SegmentedControlItem id="business">
                      <Briefcase />
                      <Text>Business Card</Text>
                    </SegmentedControlItem>
                    <SegmentedControlItem id="personal">
                      <User />
                      <Text>Personal Card</Text>
                    </SegmentedControlItem>
                  </SegmentedControl>
                </div>

                {!isPersonal && (
                  <>
                    <Picker
                      label="Card Template Style"
                      selectedKey={styleId}
                      onSelectionChange={(k) =>
                        onUpdateState((draft) => {
                          draft.business.cardStyle = String(k);
                        })
                      }
                    >
                      {CARD_STYLES.map((s) => (
                        <PickerItem key={s.id} id={s.id}>
                          {s.label}
                        </PickerItem>
                      ))}
                    </Picker>

                    <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                      <Text styles={style({ font: 'ui-sm', color: 'neutral-subdued' })}>QR Code Encodes</Text>
                      <SegmentedControl
                        aria-label="QR Code Mode"
                        selectedKey={qrMode}
                        onSelectionChange={(k) => setQrMode(String(k))}
                      >
                        <SegmentedControlItem id="vcard">
                          <User />
                          <Text>Full vCard</Text>
                        </SegmentedControlItem>
                        <SegmentedControlItem id="website">
                          <GlobeGrid />
                          <Text>Primary Link</Text>
                        </SegmentedControlItem>
                      </SegmentedControl>
                    </div>
                  </>
                )}

                <div
                  className={style({
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    padding: 16,
                    borderRadius: 'lg',
                    backgroundColor: 'layer-1'
                  })}
                >
                  <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Download &amp; Share</Text>
                  <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 })}>
                    <Button
                      variant="accent"
                      size="S"
                      onPress={async () => {
                        await exportBusinessCardPng(state, { side: 'front', qrPayload, cardType });
                        showToast(`Front ${cardType} card PNG downloaded!`, 'positive');
                      }}
                    >
                      <Download />
                      <Text>Front PNG</Text>
                    </Button>
                    <Button
                      variant="secondary"
                      size="S"
                      onPress={async () => {
                        await exportBusinessCardPng(state, { side: 'back', qrPayload, cardType });
                        showToast(`Back QR ${cardType} card PNG downloaded!`, 'positive');
                      }}
                    >
                      <Download />
                      <Text>Back QR PNG</Text>
                    </Button>
                    <Button
                      variant="accent"
                      size="S"
                      onPress={() => {
                        const vcf = buildVCardString(state, { compact: false, cardType });
                        const safeName = (state.profile?.name || 'contact').toLowerCase().replace(/[^a-z0-9]+/g, '-');
                        downloadTextFile(`${safeName}-${cardType}.vcf`, vcf);
                        showToast('vCard (.vcf) downloaded!', 'positive');
                      }}
                    >
                      <User />
                      <Text>Download .vcf</Text>
                    </Button>
                    <Button
                      variant="secondary"
                      fillStyle="outline"
                      size="S"
                      onPress={() => {
                        navigator.clipboard?.writeText(buildVCardString(state, { compact: false, cardType }));
                        showToast('vCard text copied!', 'positive');
                      }}
                    >
                      <Copy />
                      <Text>Copy vCard</Text>
                    </Button>
                  </div>
                  <Button
                    variant="secondary"
                    fillStyle="outline"
                    size="S"
                    onPress={async () => {
                      await exportBusinessCardPdf(state, { cardType, qrPayload });
                      showToast('Print dialog opened — Save as PDF!', 'info');
                    }}
                  >
                    <Print />
                    <Text>Download PDF (Front &amp; Back)</Text>
                  </Button>
                  <Button
                    variant="secondary"
                    fillStyle="outline"
                    size="S"
                    onPress={() => {
                      navigator.clipboard?.writeText(buildShareBlurb(state));
                      showToast('Intro & all business links copied!', 'positive');
                    }}
                  >
                    <Share />
                    <Text>Copy Intro + All Business Links</Text>
                  </Button>
                </div>
              </div>
            </div>
          </Content>
          <Footer>
            <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
              <Button variant="secondary" onPress={onClose}>
                Done
              </Button>
            </div>
          </Footer>
        </Dialog>
      )}
    </DialogContainer>
  );
}
