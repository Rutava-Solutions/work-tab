import React from 'react';
import { Avatar as S2Avatar } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Briefcase from '@react-spectrum/s2/icons/Briefcase';
import Calendar from '@react-spectrum/s2/icons/Calendar';
import Clock from '@react-spectrum/s2/icons/Clock';
import Folder from '@react-spectrum/s2/icons/Folder';
import GlobeGrid from '@react-spectrum/s2/icons/GlobeGrid';
import MusicNote from '@react-spectrum/s2/icons/MusicNote';
import Prototyping from '@react-spectrum/s2/icons/Prototyping';
import Star from '@react-spectrum/s2/icons/Star';
import StickyNote from '@react-spectrum/s2/icons/StickyNote';
import User from '@react-spectrum/s2/icons/User';
import { getInitials } from '../utils/image.js';

export const PRESET_AVATAR_ICONS = {
  user: User,
  briefcase: Briefcase,
  prototyping: Prototyping,
  music: MusicNote,
  folder: Folder,
  globe: GlobeGrid,
  star: Star,
  calendar: Calendar,
  clock: Clock,
  sticky: StickyNote
};

const iconSmall = style({ size: 16 });
const iconMedium = style({ size: 20 });
const iconLarge = style({ size: 28 });
const iconXLarge = style({ size: 36 });

export function Avatar({ profile, size = 40 }) {
  const avatar = profile?.avatar || { type: 'initials', value: '' };

  if (avatar.type === 'upload' && avatar.value) {
    return <S2Avatar src={avatar.value} alt={profile?.name || 'Avatar'} size={size} />;
  }

  const PresetIcon = avatar.type === 'preset' ? PRESET_AVATAR_ICONS[avatar.value] : null;
  const px = `${size}px`;
  const iconStyle = size >= 72 ? iconXLarge : size >= 52 ? iconLarge : size >= 34 ? iconMedium : iconSmall;

  return (
    <div
      className={style({
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 'full',
        backgroundColor: 'accent-subtle',
        color: 'accent-1100',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'accent-500',
        font: 'title',
        fontWeight: 'bold',
        flexShrink: 0,
        userSelect: 'none'
      })}
      style={{ width: px, height: px, fontSize: Math.max(12, Math.round(size * 0.36)) }}
      aria-label={profile?.name || 'Avatar'}
    >
      {PresetIcon ? <PresetIcon styles={iconStyle} /> : <span>{getInitials(profile?.name)}</span>}
    </div>
  );
}
