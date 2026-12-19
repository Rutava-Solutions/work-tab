import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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

function getIsoWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

function getTimezoneLabel(date) {
  try {
    const tzPart = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
      .formatToParts(date)
      .find((p) => p.type === 'timeZoneName')?.value;
    const offsetMin = -date.getTimezoneOffset();
    const sign = offsetMin >= 0 ? '+' : '-';
    const abs = Math.abs(offsetMin);
    const hrs = Math.floor(abs / 60);
    const mins = abs % 60;
    const utcOffset = mins ? `UTC${sign}${hrs}:${String(mins).padStart(2, '0')}` : `UTC${sign}${hrs}`;
    if (tzPart && !tzPart.startsWith('GMT')) return `${tzPart} · ${utcOffset}`;
    return utcOffset;
  } catch {
    return 'Local Time';
  }
}

export function ClockWidget({ state, onUpdateState }) {
  const [now, setNow] = useState(() => new Date());
  const textRef = useRef(null);
  const [viewBox, setViewBox] = useState('0 -106 220 120');

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const firstName = (state.profile?.name || 'Friend').trim().split(/\s+/)[0];
  const use24h = state.settings?.clockFormat === '24h';
  const showSeconds = Boolean(state.settings?.showSeconds);
  const clockYScale = showSeconds ? 1.56 : 1.44;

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

  const sec = now.getSeconds();
  const secStr = String(sec).padStart(2, '0');
  const secPct = Math.round(((sec + 1) / 60) * 100);

  const minutesElapsed = now.getHours() * 60 + now.getMinutes();
  const dayPct = Math.round((minutesElapsed / 1440) * 100);
  const minsRemaining = Math.max(0, 1440 - minutesElapsed);
  const remHours = Math.floor(minsRemaining / 60);
  const remMins = minsRemaining % 60;

  const dateStr = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(now);

  const isoWeek = useMemo(() => getIsoWeek(now), [now.getFullYear(), now.getMonth(), now.getDate()]);
  const tzLabel = useMemo(() => getTimezoneLabel(now), [now.getTimezoneOffset()]);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    try {
      const b = el.getBBox();
      if (b.width > 0 && b.height > 0) {
        const padX = 2;
        const padY = 3;
        setViewBox(
          `${(b.x - padX).toFixed(2)} ${(b.y * clockYScale - padY).toFixed(2)} ${(b.width + padX * 2).toFixed(2)} ${(b.height * clockYScale + padY * 2).toFixed(2)}`
        );
      }
    } catch {
      // Ignore measurement failure on unattached SVG.
    }
  }, [mainTime, use24h, showSeconds, clockYScale]);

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
      {/* Top Bar: Greeting + Quick SEC / Format Toggles */}
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <div style={{ minWidth: 0, flex: '1 1 auto', overflow: 'hidden', display: 'flex' }}>
          <Badge variant="accent" fillStyle="subtle">
            <Clock />
            <Text styles={style({ truncate: true })}>
              {getGreeting(now.getHours())}, {firstName}
            </Text>
          </Badge>
        </div>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 })}>
          <ToggleButton
            size="S"
            aria-label="Toggle seconds display"
            isSelected={showSeconds}
            UNSAFE_style={{ minWidth: 34, paddingInline: 7 }}
            onChange={(selected) =>
              onUpdateState((draft) => {
                draft.settings.showSeconds = selected;
              })
            }
          >
            SEC
          </ToggleButton>
          <ToggleButton
            size="S"
            aria-label="Toggle 12h or 24h clock"
            isSelected={use24h}
            UNSAFE_style={{ minWidth: 34, paddingInline: 7 }}
            onChange={(selected) =>
              onUpdateState((draft) => {
                draft.settings.clockFormat = selected ? '24h' : '12h';
              })
            }
          >
            {use24h ? '24H' : '12H'}
          </ToggleButton>
        </div>
      </div>

      {/* Hero Full-Width Tall Clock Dial */}
      <div className="wt-subcard wt-clock-stage">
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 0
          }}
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
            <g transform={`scale(1, ${clockYScale})`}>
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
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className="wt-clock-period-pill">{use24h ? '24H' : dayPeriod || '12H'}</span>
              {!showSeconds && (
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                    opacity: 0.78
                  }}
                >
                  :{secStr}s
                </span>
              )}
            </div>
            <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', fontWeight: 'medium' })}>
              {tzLabel}
            </Text>
          </div>
          <div className="wt-clock-track" title={`Minute progress: ${sec}s / 60s`}>
            <div className="wt-clock-track-fill" style={{ width: `${secPct}%` }} />
          </div>
        </div>
      </div>

      {/* Footer: Date + ISO Week + Day Elapsed Progress */}
      <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
        <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
          <Text styles={style({ font: 'body-sm', fontWeight: 'bold' })}>{dateStr}</Text>
          <Badge variant="neutral" fillStyle="subtle" size="S">
            Wk {isoWeek}
          </Badge>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>Day elapsed · {dayPct}%</Text>
            <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', fontWeight: 'medium' })}>
              {remHours}h {remMins}m left
            </Text>
          </div>
          <div className="wt-clock-track" style={{ height: 4 }}>
            <div className="wt-clock-track-fill" style={{ width: `${dayPct}%`, opacity: 0.85 }} />
          </div>
        </div>
      </div>
    </article>
  );
}
