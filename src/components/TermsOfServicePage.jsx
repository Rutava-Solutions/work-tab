import React from 'react';
import { ActionButton, Badge, Button, Divider, Link, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import ChevronLeft from '@react-spectrum/s2/icons/ChevronLeft';
import FileText from '@react-spectrum/s2/icons/FileText';
import { PRIVACY_POLICY_URL } from './PrivacyPolicyPage.jsx';

export const TERMS_OF_SERVICE_URL = 'https://worktab.rutava.solutions/terms_of_service';

export function TermsOfServicePage({ onBack }) {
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
          aria-label="Terms of Service"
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
            <FileText />
            <Badge variant="accent" fillStyle="subtle" size="S">
              Effective Date: 11 December 2026
            </Badge>
          </div>

          <Text styles={style({ font: 'heading-lg', fontWeight: 'bold' })}>Terms of Service for Work Tab</Text>
          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
            Published by Rutava Solutions · Apache License 2.0 Open Source Workspace
          </Text>

          <Divider size="S" />

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>1. License &amp; Permitted Use</Text>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              Work Tab is released under the Apache License 2.0. You may use it free of charge for personal or commercial productivity and agency work, provided you comply with applicable laws and do not abuse third-party APIs or impersonate Rutava Solutions.
            </Text>
          </div>

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>2. Data Ownership &amp; Backup Responsibility</Text>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              You retain 100% ownership of all records and files created in Work Tab. Because data is stored locally on your device and your Credential Vault PIN never leaves your browser, you are responsible for keeping backups (JSON export or optional Google Drive Sync) and remembering your Vault PIN.
            </Text>
          </div>

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>3. Optional Google Drive Integration</Text>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              Connecting Google Drive stores your workspace backup in your own Google Drive account under Google’s terms and our{' '}
              <Link href={PRIVACY_POLICY_URL} target="_blank" rel="noopener noreferrer">
                Privacy Policy
              </Link>.
            </Text>
          </div>

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>4. No Warranty &amp; Limitation of Liability</Text>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              Work Tab is provided &ldquo;AS IS&rdquo; without warranties of any kind. To the maximum extent permitted by law, Rutava Solutions is not liable for indirect, incidental, or consequential damages, including data or revenue loss.
            </Text>
          </div>

          <Divider size="S" />

          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              Questions? Contact <Link href="mailto:info@rutava.solutions">info@rutava.solutions</Link>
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
