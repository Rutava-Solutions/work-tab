import React from 'react';
import { Text } from '../ui/kit.jsx';
import { Checkmark } from '../ui/icons.jsx';

export const NOTE_TINTS = [
  { id: 'default', label: 'Neutral', color: '#6b7280' },
  { id: 'primary', label: 'Accent Blue', color: '#3b63fb' },
  { id: 'secondary', label: 'Seafoam', color: '#10b981' },
  { id: 'tertiary', label: 'Indigo', color: '#8b5cf6' }
];

/**
 * Direct circular swatch selector for note card tints (no dropdown).
 */
export function NoteTintCircles({ value = 'primary', onChange }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <Text UNSAFE_style={{ fontSize: 12, fontWeight: 600, opacity: 0.85 }}>Card Tint</Text>
      <div role="radiogroup" aria-label="Card Tint" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {NOTE_TINTS.map((t) => {
          const selected = value === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={t.label}
              title={t.label}
              onClick={() => onChange?.(t.id)}
              style={{
                width: 28,
                height: 28,
                borderRadius: '9999px',
                border: selected ? '2px solid #ffffff' : '1px solid rgba(128, 128, 128, 0.45)',
                backgroundColor: t.color,
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: 0,
                outline: selected ? `2px solid ${t.color}` : 'none',
                outlineOffset: 2,
                transition: 'transform 120ms ease'
              }}
            >
              {selected && <Checkmark size="XS" UNSAFE_style={{ width: 14, height: 14, color: '#ffffff' }} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
