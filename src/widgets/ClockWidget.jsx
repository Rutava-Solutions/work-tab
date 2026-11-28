import React, { useEffect, useState } from 'react';
import { Badge, Text, ToggleButton } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Clock from '@react-spectrum/s2/icons/Clock';

function getGreeting(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Burning midnight oil';
}

export function ClockWidget({ state, onUpdateState }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const firstName = (state.profile?.name || 'Friend').trim().split(/\s+/)[0];
  const use24h = state.settings?.clockFormat === '24h';
  const showSeconds = Boolean(state.settings?.showSeconds);

  const timeStr = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: showSeconds ? '2-digit' : undefined,
    hour12: !use24h
  }).format(now);

  const dateStr = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(now);

  return (
    <article
      aria-label="Clock and greeting"
      className={style({
        gridColumnEnd: { default: 'span 12', md: 'span 12', lg: 'span 3' },
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 12
      })}
    >
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <Badge variant="accent" fillStyle="subtle">
          <Clock />
          <Text>
            {getGreeting(now.getHours())}, {firstName}
          </Text>
        </Badge>
        <ToggleButton
          size="S"
          aria-label="Toggle 12h or 24h clock"
          isSelected={use24h}
          onChange={(selected) =>
            onUpdateState((draft) => {
              draft.settings.clockFormat = selected ? '24h' : '12h';
            })
          }
        >
          {use24h ? '24H' : '12H'}
        </ToggleButton>
      </div>

      <div
        style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.03em' }}
        className={style({ font: 'heading-3xl', fontWeight: 'extra-bold', color: 'heading' })}
      >
        {timeStr}
      </div>

      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <Text styles={style({ font: 'body-sm', color: 'neutral-subdued', fontWeight: 'medium' })}>{dateStr}</Text>
        <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>Local Time</Text>
      </div>
    </article>
  );
}
