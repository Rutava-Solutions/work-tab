import React from 'react';
import { Avatar as S2Avatar } from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Briefcase,
  Calendar,
  Clock,
  Folder,
  GlobeGrid,
  MusicNote,
  Prototyping,
  Star,
  StickyNote,
  User
} from '../ui/icons.jsx';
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

const iconTiny = style({ size: 12 });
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
  const iconStyle = size >= 72 ? iconXLarge : size >= 52 ? iconLarge : size >= 34 ? iconMedium : size <= 24 ? iconTiny : iconSmall;
  const iconPx = size <= 24 ? 13 : undefined;

  return (
    <div
      className={`wt-avatar-badge ${style({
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
      })}`}
      style={{
        width: px,
        height: px,
        fontSize: size <= 24 ? 10 : Math.max(12, Math.round(size * 0.36)),
        lineHeight: 1
      }}
      aria-label={profile?.name || 'Avatar'}
    >
      {PresetIcon ? <PresetIcon size={iconPx} styles={iconStyle} /> : <span>{getInitials(profile?.name)}</span>}
    </div>
  );
}
