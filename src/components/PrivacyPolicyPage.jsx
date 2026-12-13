import React from 'react';
import { ActionButton, Badge, Button, Divider, Link, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import ChevronLeft from '@react-spectrum/s2/icons/ChevronLeft';
import Lock from '@react-spectrum/s2/icons/Lock';

export const PRIVACY_POLICY_URL = 'https://worktab.rutava.solutions/privacy_policy';

export function PrivacyPolicyPage({ onBack }) {
  return (
    <div
      className={style({
        minHeight: 'screen',
        paddingX: { default: 16, sm: 24 },
        paddingY: 32,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      })}
    >
      <div className={style({ width: 'full', maxWidth: '[840px]', display: 'flex', flexDirection: 'column', gap: 16 })}>
        <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
          <div className={style({ display: 'flex', alignItems: 'center', gap: 12 })}>
            <img
              src="./assets/work-tab-logo.webp"
              alt="Work Tab"
              style={{ width: 36, height: 36, borderRadius: 9, objectFit: 'cover', display: 'block' }}
            />
            <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Work Tab</Text>
          </div>
          {onBack && (
            <ActionButton size="S" onPress={onBack}>
              <ChevronLeft />
              <Text>Back to Workspace</Text>
            </ActionButton>
          )}
        </div>

        <article
          aria-label="Privacy Policy"
          className={style({
            backgroundColor: 'layer-2',
            borderRadius: 'xl',
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: 'gray-200',
            padding: 28,
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          })}
        >
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
            <Lock />
            <Badge variant="accent" fillStyle="subtle" size="S">
              Effective Date: 11 December 2026
            </Badge>
          </div>

          <Text styles={style({ font: 'heading-lg', fontWeight: 'bold' })}>Privacy Policy for Work Tab</Text>
          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
            Published by Rutava Solutions · Offline-first Chrome Extension &amp; Workspace
          </Text>

          <Divider size="S" />

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>1. Offline-First Local Storage</Text>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              Work Tab stores your profile, business card data, clients, leads, quotations, invoices, expenses, tasks, reminders, notes, email templates, and saved prompts locally in chrome.storage.local (or browser localStorage in web preview). Rutava Solutions does not operate analytics, tracking scripts, ads, or external user databases.
            </Text>
          </div>

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>2. PIN-Encrypted Credential Vault</Text>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              Credentials stored in your Credential Vault are encrypted client-side using PBKDF2-SHA256 and AES-GCM-256 before saving. Your PIN never leaves your browser and is never readable in plaintext.
            </Text>
          </div>

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>3. Optional Google Drive Auto-Sync &amp; Limited Use</Text>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              If you connect Google Drive via Chrome’s OAuth 2.0 flow, Work Tab accesses only its private application folder (drive.appdata) to sync work-tab-sync.json plus your account email/name (userinfo.email, userinfo.profile). Work Tab cannot view or edit any other Drive files and strictly complies with the Google API Services User Data Policy, including Limited Use requirements.
            </Text>
          </div>

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>4. Permissions &amp; User Control</Text>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              Permissions (storage, alarms, search, sidePanel, identity, optional notifications) power core workspace features only. You can export JSON backups, disconnect Google Drive, or erase all local data anytime in Settings.
            </Text>
          </div>

          <Divider size="S" />

          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              Questions? Contact Rutava Solutions at{' '}
              <Link href="mailto:info@rutava.solutions">info@rutava.solutions</Link>
            </Text>
            <Button
              variant="secondary"
              size="S"
              onPress={() => window.open('https://rutava.solutions', '_blank', 'noopener,noreferrer')}
            >
              rutava.solutions
            </Button>
          </div>
        </article>
      </div>
    </div>
  );
}
