import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Badge, Text, ToggleButton } from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Clock
} from '../ui/icons.jsx';

function getGreeting(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Burning midnight oil';
}

const CLOCK_Y_SCALE = 1.42;

export function ClockWidget({ state, onUpdateState }) {
  const [now, setNow] = useState(() => new Date());
  const textRef = useRef(null);
  const [viewBox, setViewBox] = useState('0 -98 220 112');

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const firstName = (state.profile?.name || 'Friend').trim().split(/\s+/)[0];
  const use24h = state.settings?.clockFormat === '24h';
  const showSeconds = Boolean(state.settings?.showSeconds);

  const parts = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: showSeconds ? '2-digit' : undefined,
    hour12: !use24h
  }).formatToParts(now);

  const dayPeriod = !use24h ? parts.find((p) => p.type === 'dayPeriod')?.value || '' : '';
  const mainTime = parts
    .filter((p) => p.type !== 'dayPeriod' && !(p.type === 'literal' && !p.value.trim()))
    .map((p) => p.value)
    .join('')
    .trim();

  const dateStr = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(now);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    try {
      const b = el.getBBox();
      if (b.width > 0 && b.height > 0) {
        const padX = 2;
        const padY = 3;
        setViewBox(
          `${(b.x - padX).toFixed(2)} ${(b.y * CLOCK_Y_SCALE - padY).toFixed(2)} ${(b.width + padX * 2).toFixed(2)} ${(b.height * CLOCK_Y_SCALE + padY * 2).toFixed(2)}`
        );
      }
    } catch {
      // Ignore measurement failure on unattached SVG.
    }
  }, [mainTime, use24h, showSeconds]);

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
        padding: 16,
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
        className={style({
          flex: 1,
          width: 'full',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'center',
          gap: 8,
          minWidth: 0
        })}
      >
        <svg
          role="img"
          aria-label={dayPeriod ? `${mainTime} ${dayPeriod}` : mainTime}
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid meet"
          style={{
            width: '100%',
            height: 'auto',
            maxHeight: 220,
            display: 'block',
            overflow: 'visible'
          }}
        >
          <g transform={`scale(1, ${CLOCK_Y_SCALE})`}>
            <text
              ref={textRef}
              x="0"
              y="0"
              fill="currentColor"
              style={{
                fontFamily: '"Bahnschrift Condensed", "Arial Narrow", "Roboto Condensed", "Oswald", sans-serif',
                fontStretch: 'condensed',
                fontSize: 100,
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-0.03em'
              }}
            >
              {mainTime}
            </text>
          </g>
        </svg>
        {dayPeriod && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>TIME OF DAY</Text>
            <Text styles={style({ font: 'title-sm', fontWeight: 'extra-bold', color: 'heading' })}>{dayPeriod}</Text>
          </div>
        )}
      </div>

      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <Text styles={style({ font: 'body-sm', color: 'neutral-subdued', fontWeight: 'medium' })}>{dateStr}</Text>
        <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>{use24h ? '24H' : 'Local Time'}</Text>
      </div>
    </article>
  );
}
