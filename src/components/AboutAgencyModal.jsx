import React, { useState } from 'react';
import {
  ActionButton,
  Button,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Footer,
  Heading,
  Link,
  Text
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Copy from '@react-spectrum/s2/icons/Copy';
import DevicePhone from '@react-spectrum/s2/icons/DevicePhone';
import Email from '@react-spectrum/s2/icons/Email';
import GlobeGrid from '@react-spectrum/s2/icons/GlobeGrid';
import HeartFilled from '@react-spectrum/s2/icons/HeartFilled';
import Lock from '@react-spectrum/s2/icons/Lock';
import FileText from '@react-spectrum/s2/icons/FileText';
import { PRIVACY_POLICY_URL } from './PrivacyPolicyPage.jsx';
import { TERMS_OF_SERVICE_URL } from './TermsOfServicePage.jsx';

const AGENCY_INFO = {
  appName: 'Work Tab',
  name: 'Rutava Solutions',
  website: 'https://rutava.solutions',
  logoUrl: 'https://rutava.solutions/_astro/logo-dark.CGGyetuD.webp',
  email: 'info@rutava.solutions',
  contactPerson: 'Ronak Thakkar',
  phone: '+918018801808',
  phoneDisplay: '+91 80188 01808'
};

export function AboutAgencyModal({ isOpen, onClose, showToast }) {
  const [logoError, setLogoError] = useState(false);

  return (
    <DialogContainer onDismiss={onClose}>
      {isOpen && (
        <Dialog size="M" isDismissible>
          <Heading>About {AGENCY_INFO.appName} &amp; Hire Us</Heading>
          <Content>
            <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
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
                <img
                  src="./assets/work-tab-logo.webp"
                  alt="Work Tab"
                  style={{ width: 38, height: 38, borderRadius: 9, objectFit: 'cover', display: 'block', flexShrink: 0 }}
                />
                <div className={style({ display: 'flex', flexDirection: 'column', gap: 2 })}>
                  <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Work Tab</Text>
                  <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                    Chrome New Tab Workspace · Apache 2.0 Open Source
                  </Text>
                </div>
              </div>

              {/* Minimal light-surface brand showcase so dark logo renders sharply in any theme */}
              <div
                style={{
                  background: '#f8fafc',
                  color: '#0f172a',
                  border: '1px solid #e2e8f0',
                  borderRadius: 14,
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  {!logoError ? (
                    <img
                      src={AGENCY_INFO.logoUrl}
                      alt={AGENCY_INFO.name}
                      onError={() => setLogoError(true)}
                      style={{ height: 34, width: 'auto', objectFit: 'contain', display: 'block' }}
                    />
                  ) : (
                    <strong style={{ fontSize: 18, letterSpacing: '-0.02em' }}>{AGENCY_INFO.name}</strong>
                  )}
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      background: '#eef2ff',
                      color: '#274dea',
                      padding: '4px 10px',
                      borderRadius: 999
                    }}
                  >
                    Hire Us
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 600 }}>
                  <HeartFilled UNSAFE_style={{ color: '#e11d48', width: 16, height: 16 }} />
                  <span>{AGENCY_INFO.appName} is made with love by {AGENCY_INFO.name}</span>
                </div>

                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: '#475569' }}>
                  Need a custom Chrome Extension, React web app, design system, or full-stack MVP? Partner with{' '}
                  <strong>{AGENCY_INFO.name}</strong> to design and ship fast, reliable software.
                </p>
              </div>

              <Divider size="S" />

              <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                <div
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
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                    <GlobeGrid />
                    <Link href={AGENCY_INFO.website} target="_blank" rel="noopener noreferrer">
                      {AGENCY_INFO.website}
                    </Link>
                  </div>
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label="Copy agency website"
                    onPress={() => {
                      navigator.clipboard?.writeText(AGENCY_INFO.website);
                      showToast('Copied website URL!', 'positive');
                    }}
                  >
                    <Copy />
                  </ActionButton>
                </div>

                <div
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
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                    <Email />
                    <Link href={`mailto:${AGENCY_INFO.email}`}>{AGENCY_INFO.email}</Link>
                  </div>
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label="Copy agency email"
                    onPress={() => {
                      navigator.clipboard?.writeText(AGENCY_INFO.email);
                      showToast('Copied email address!', 'positive');
                    }}
                  >
                    <Copy />
                  </ActionButton>
                </div>

                <div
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
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                    <DevicePhone />
                    <Text styles={style({ font: 'body-sm' })}>
                      {AGENCY_INFO.contactPerson} ·{' '}
                    </Text>
                    <Link href={`tel:${AGENCY_INFO.phone}`}>{AGENCY_INFO.phoneDisplay}</Link>
                  </div>
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label="Copy agency phone"
                    onPress={() => {
                      navigator.clipboard?.writeText(AGENCY_INFO.phone);
                      showToast('Copied phone number!', 'positive');
                    }}
                  >
                    <Copy />
                  </ActionButton>
                </div>

                <div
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
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                    <Lock />
                    <Link href={PRIVACY_POLICY_URL} target="_blank" rel="noopener noreferrer">
                      Privacy Policy (11 December 2026)
                    </Link>
                  </div>
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label="Copy Privacy Policy URL"
                    onPress={() => {
                      navigator.clipboard?.writeText(PRIVACY_POLICY_URL);
                      showToast('Copied Privacy Policy URL!', 'positive');
                    }}
                  >
                    <Copy />
                  </ActionButton>
                </div>

                <div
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
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                    <FileText />
                    <Link href={TERMS_OF_SERVICE_URL} target="_blank" rel="noopener noreferrer">
                      Terms of Service (11 December 2026)
                    </Link>
                  </div>
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label="Copy Terms of Service URL"
                    onPress={() => {
                      navigator.clipboard?.writeText(TERMS_OF_SERVICE_URL);
                      showToast('Copied Terms of Service URL!', 'positive');
                    }}
                  >
                    <Copy />
                  </ActionButton>
                </div>
              </div>
            </div>
          </Content>
          <Footer>
            <div className={style({ display: 'flex', justifyContent: 'space-between', gap: 8, width: 'full' })}>
              <Button
                variant="accent"
                onPress={() => window.open(AGENCY_INFO.website, '_blank', 'noopener,noreferrer')}
              >
                Visit Rutava Solutions
              </Button>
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
