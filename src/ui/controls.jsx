import React, { useRef } from 'react';
import {
  ActionButton as S2ActionButton,
  Avatar as S2AvatarNative,
  Badge as S2Badge,
  Button as S2Button,
  ButtonGroup as S2ButtonGroup,
  Divider as S2Divider,
  FileTrigger as S2FileTrigger,
  InlineAlert as S2InlineAlert,
  Link as S2Link,
  ProgressBar as S2ProgressBar,
  StatusLight as S2StatusLight,
  Text as S2Text,
  ToggleButton as S2ToggleButton
} from '@react-spectrum/s2';
import MuiAlert from '@mui/material/Alert';
import MuiAvatar from '@mui/material/Avatar';
import MuiButton from '@mui/material/Button';
import MuiChip from '@mui/material/Chip';
import MuiDivider from '@mui/material/Divider';
import MuiLinearProgress from '@mui/material/LinearProgress';
import MuiLink from '@mui/material/Link';
import MuiToggleButton from '@mui/material/ToggleButton';
import {
  Avatar as FluentAvatarNative,
  Badge as FluentBadge,
  Button as FluentButton,
  Divider as FluentDivider,
  Link as FluentLink,
  MessageBar as FluentMessageBar,
  ProgressBar as FluentProgressBar,
  ToggleButton as FluentToggleButton
} from '@fluentui/react-components';
import { useDesignTheme } from './ThemeContext.jsx';

export function Button({
  children,
  variant = 'secondary',
  fillStyle = 'fill',
  size = 'M',
  isDisabled = false,
  isPending = false,
  type = 'button',
  form,
  autoFocus,
  onPress,
  onClick,
  styles,
  UNSAFE_style,
  UNSAFE_className,
  ...rest
}) {
  const { uiTheme } = useDesignTheme();

  if (uiTheme === 'stock') {
    return (
      <S2Button
        variant={variant}
        fillStyle={fillStyle}
        size={size}
        isDisabled={isDisabled}
        isPending={isPending}
        type={type}
        form={form}
        autoFocus={autoFocus}
        onPress={onPress || onClick}
        styles={styles}
        UNSAFE_style={UNSAFE_style}
        UNSAFE_className={UNSAFE_className}
        {...rest}
      >
        {children}
      </S2Button>
    );
  }

  const handleClick = (e) => {
    onPress?.(e);
    onClick?.(e);
  };

  if (uiTheme === 'material') {
    const muiVariant = variant === 'accent' || variant === 'negative' ? 'contained' : fillStyle === 'outline' ? 'outlined' : 'outlined';
    const muiColor = variant === 'negative' ? 'error' : variant === 'accent' ? 'primary' : 'inherit';
    const muiSize = size === 'S' ? 'small' : size === 'L' ? 'large' : 'medium';
    return (
      <MuiButton
        variant={muiVariant}
        color={muiColor}
        size={muiSize}
        disabled={isDisabled || isPending}
        type={type}
        form={form}
        autoFocus={autoFocus}
        onClick={handleClick}
        className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined}
        style={UNSAFE_style}
        sx={{
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: UNSAFE_style?.borderRadius || '9999px',
          minWidth: UNSAFE_style?.width ? 0 : undefined,
          gap: 0.75,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          whiteSpace: 'nowrap',
          '& svg': { width: 16, height: 16, flexShrink: 0 }
        }}
        aria-label={rest['aria-label']}
      >
        {children}
      </MuiButton>
    );
  }

  // Fluent UI
  const appearance = variant === 'accent' ? 'primary' : fillStyle === 'outline' ? 'outline' : 'secondary';
  const fluentSize = size === 'S' ? 'small' : size === 'L' ? 'large' : 'medium';
  const fluentStyle =
    variant === 'negative'
      ? { backgroundColor: '#c50f1f', color: '#ffffff', borderColor: '#c50f1f', ...UNSAFE_style }
      : { ...UNSAFE_style };

  return (
    <FluentButton
      appearance={appearance}
      size={fluentSize}
      disabled={isDisabled || isPending}
      type={type}
      form={form}
      autoFocus={autoFocus}
      onClick={handleClick}
      className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        minWidth: fluentStyle?.width ? 0 : undefined,
        whiteSpace: 'nowrap',
        ...fluentStyle
      }}
      aria-label={rest['aria-label']}
    >
      {children}
    </FluentButton>
  );
}

export function ActionButton({
  children,
  isQuiet = false,
  size = 'M',
  isDisabled = false,
  onPress,
  onClick,
  styles,
  UNSAFE_style,
  UNSAFE_className,
  ...rest
}) {
  const { uiTheme, isDark } = useDesignTheme();

  if (uiTheme === 'stock') {
    return (
      <S2ActionButton
        isQuiet={isQuiet}
        size={size}
        isDisabled={isDisabled}
        onPress={onPress || onClick}
        styles={styles}
        UNSAFE_style={UNSAFE_style}
        UNSAFE_className={UNSAFE_className}
        {...rest}
      >
        {children}
      </S2ActionButton>
    );
  }

  const handleClick = (e) => {
    onPress?.(e);
    onClick?.(e);
  };

  if (uiTheme === 'material') {
    const isCurrentPage = rest['aria-current'] === 'page';
    return (
      <MuiButton
        variant={isQuiet ? 'text' : 'outlined'}
        color="inherit"
        size={size === 'S' ? 'small' : 'medium'}
        disabled={isDisabled}
        onClick={handleClick}
        className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined}
        style={UNSAFE_style}
        sx={{
          textTransform: 'none',
          fontWeight: isCurrentPage ? 700 : 500,
          minWidth: 32,
          paddingInline: isQuiet ? 1 : 1.5,
          borderRadius: '9999px',
          gap: 0.75,
          display: 'inline-flex',
          alignItems: 'center',
          whiteSpace: 'nowrap',
          color: isCurrentPage ? (isDark ? '#a6e22e' : '#356100') : isDark ? '#f8f8f2' : '#272822',
          backgroundColor: isCurrentPage
            ? isDark
              ? 'rgba(166, 226, 46, 0.14)'
              : 'rgba(68, 122, 0, 0.11)'
            : undefined,
          borderColor: isCurrentPage
            ? isDark
              ? 'rgba(166, 226, 46, 0.48)'
              : 'rgba(68, 122, 0, 0.42)'
            : isQuiet
            ? undefined
            : isDark
            ? '#525146'
            : '#c6c3b0',
          '&:hover': {
            backgroundColor: isCurrentPage
              ? isDark
                ? 'rgba(166, 226, 46, 0.2)'
                : 'rgba(68, 122, 0, 0.16)'
              : isDark
              ? 'rgba(248, 248, 242, 0.08)'
              : 'rgba(39, 40, 34, 0.06)'
          },
          '& svg': { width: 16, height: 16, flexShrink: 0 }
        }}
        aria-label={rest['aria-label']}
        aria-current={rest['aria-current']}
      >
        {children}
      </MuiButton>
    );
  }

  return (
    <FluentButton
      appearance={isQuiet ? 'subtle' : 'secondary'}
      size={size === 'S' ? 'small' : 'medium'}
      disabled={isDisabled}
      onClick={handleClick}
      className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        minWidth: 30,
        whiteSpace: 'nowrap',
        ...UNSAFE_style
      }}
      aria-label={rest['aria-label']}
      aria-current={rest['aria-current']}
    >
      {children}
    </FluentButton>
  );
}

export function ToggleButton({
  children,
  isSelected = false,
  onChange,
  size = 'M',
  isDisabled = false,
  styles,
  UNSAFE_style,
  UNSAFE_className,
  ...rest
}) {
  const { uiTheme } = useDesignTheme();

  if (uiTheme === 'stock') {
    return (
      <S2ToggleButton
        isSelected={isSelected}
        onChange={onChange}
        size={size}
        isDisabled={isDisabled}
        styles={styles}
        UNSAFE_style={UNSAFE_style}
        UNSAFE_className={UNSAFE_className}
        {...rest}
      >
        {children}
      </S2ToggleButton>
    );
  }

  if (uiTheme === 'material') {
    return (
      <MuiToggleButton
        value="toggle"
        selected={Boolean(isSelected)}
        disabled={isDisabled}
        size={size === 'S' ? 'small' : 'medium'}
        onChange={() => onChange?.(!isSelected)}
        className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined}
        style={UNSAFE_style}
        sx={(theme) => ({
          textTransform: 'none',
          borderRadius: '9999px',
          gap: 0.75,
          paddingInline: 1.5,
          paddingBlock: 0.5,
          borderColor: theme.palette.mode === 'dark' ? '#525146' : '#c6c3b0',
          color: theme.palette.mode === 'dark' ? '#e6e4d8' : '#272822',
          '&.Mui-selected': {
            color: theme.palette.primary.main,
            borderColor: theme.palette.primary.main,
            backgroundColor:
              theme.palette.mode === 'dark' ? 'rgba(166, 226, 46, 0.16)' : 'rgba(68, 122, 0, 0.12)',
            '&:hover': {
              backgroundColor:
                theme.palette.mode === 'dark' ? 'rgba(166, 226, 46, 0.24)' : 'rgba(68, 122, 0, 0.18)'
            }
          },
          '& svg': { width: 16, height: 16, flexShrink: 0 }
        })}
        aria-label={rest['aria-label']}
      >
        {children}
      </MuiToggleButton>
    );
  }

  return (
    <FluentToggleButton
      checked={Boolean(isSelected)}
      disabled={isDisabled}
      size={size === 'S' ? 'small' : 'medium'}
      onClick={() => onChange?.(!isSelected)}
      className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, ...UNSAFE_style }}
      aria-label={rest['aria-label']}
    >
      {children}
    </FluentToggleButton>
  );
}

export function ButtonGroup({ children, styles }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') return <S2ButtonGroup styles={styles}>{children}</S2ButtonGroup>;
  return (
    <div className={styles || undefined} style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      {children}
    </div>
  );
}

export function Badge({ children, variant = 'neutral', fillStyle = 'subtle', size = 'M' }) {
  const { uiTheme, isDark } = useDesignTheme();
  if (uiTheme === 'stock') {
    return (
      <S2Badge variant={variant} fillStyle={fillStyle} size={size}>
        {children}
      </S2Badge>
    );
  }

  if (uiTheme === 'material') {
    const monokaiChipSx = {
      height: size === 'S' ? 22 : 26,
      borderRadius: '9999px',
      '& svg': { width: 13, height: 13 }
    };
    const paletteMap = {
      positive: isDark
        ? { bgcolor: 'rgba(166, 226, 46, 0.16)', color: '#a6e22e', border: '1px solid rgba(166, 226, 46, 0.38)' }
        : { bgcolor: 'rgba(68, 122, 0, 0.12)', color: '#356100', border: '1px solid rgba(68, 122, 0, 0.3)' },
      negative: isDark
        ? { bgcolor: 'rgba(249, 38, 114, 0.16)', color: '#ff6b9d', border: '1px solid rgba(249, 38, 114, 0.42)' }
        : { bgcolor: 'rgba(209, 23, 90, 0.1)', color: '#b50f4b', border: '1px solid rgba(209, 23, 90, 0.28)' },
      notice: isDark
        ? { bgcolor: 'rgba(253, 151, 31, 0.16)', color: '#fd971f', border: '1px solid rgba(253, 151, 31, 0.4)' }
        : { bgcolor: 'rgba(184, 92, 0, 0.1)', color: '#994b00', border: '1px solid rgba(184, 92, 0, 0.28)' },
      informative: isDark
        ? { bgcolor: 'rgba(102, 217, 239, 0.15)', color: '#66d9ef', border: '1px solid rgba(102, 217, 239, 0.38)' }
        : { bgcolor: 'rgba(0, 122, 148, 0.1)', color: '#006278', border: '1px solid rgba(0, 122, 148, 0.28)' },
      accent: isDark
        ? { bgcolor: 'rgba(166, 226, 46, 0.18)', color: '#a6e22e', border: '1px solid rgba(166, 226, 46, 0.45)' }
        : { bgcolor: 'rgba(68, 122, 0, 0.12)', color: '#356100', border: '1px solid rgba(68, 122, 0, 0.35)' },
      neutral: isDark
        ? { bgcolor: '#36372f', color: '#e6e4d8', border: '1px solid #525146' }
        : { bgcolor: '#eae8dc', color: '#272822', border: '1px solid #c9c6b3' }
    };
    const tone = paletteMap[variant] || paletteMap.neutral;
    return (
      <MuiChip
        size="small"
        variant={fillStyle === 'outline' ? 'outlined' : 'filled'}
        label={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600 }}>
            {children}
          </span>
        }
        sx={{ ...monokaiChipSx, ...tone }}
      />
    );
  }

  const fluentColorMap = {
    positive: 'success',
    negative: 'danger',
    notice: 'warning',
    informative: 'informative',
    accent: 'brand',
    neutral: 'subtle'
  };
  return (
    <FluentBadge
      appearance={fillStyle === 'outline' ? 'outline' : 'tint'}
      color={fluentColorMap[variant] || 'subtle'}
      size={size === 'S' ? 'small' : 'medium'}
      shape="rounded"
      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
    >
      {children}
    </FluentBadge>
  );
}

export function Text({ children, styles, UNSAFE_style, UNSAFE_className }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') {
    return (
      <S2Text styles={styles} UNSAFE_style={UNSAFE_style} UNSAFE_className={UNSAFE_className}>
        {children}
      </S2Text>
    );
  }
  return (
    <span className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined} style={UNSAFE_style}>
      {children}
    </span>
  );
}

export function Divider({ size = 'M', orientation = 'horizontal' }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') return <S2Divider size={size} orientation={orientation} />;
  if (uiTheme === 'material') return <MuiDivider orientation={orientation} flexItem={orientation === 'vertical'} />;
  return <FluentDivider vertical={orientation === 'vertical'} />;
}

export function Avatar({ src, alt, size = 40 }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') return <S2AvatarNative src={src} alt={alt} size={size} />;
  if (uiTheme === 'material') {
    return (
      <MuiAvatar src={src || undefined} alt={alt} sx={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.4)) }}>
        {!src && (alt || 'U').slice(0, 1).toUpperCase()}
      </MuiAvatar>
    );
  }
  const fluentSize = size <= 22 ? 20 : size <= 28 ? 24 : size <= 36 ? 32 : size <= 44 ? 40 : 56;
  return <FluentAvatarNative image={src ? { src } : undefined} name={alt || 'User'} size={fluentSize} />;
}

export function Link({ children, href, target, rel, onPress }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') {
    return (
      <S2Link href={href} target={target} rel={rel} onPress={onPress}>
        {children}
      </S2Link>
    );
  }
  if (uiTheme === 'material') {
    return (
      <MuiLink href={href} target={target} rel={rel} onClick={onPress} underline="hover">
        {children}
      </MuiLink>
    );
  }
  return (
    <FluentLink href={href} target={target} rel={rel} onClick={onPress}>
      {children}
    </FluentLink>
  );
}

export function StatusLight({ variant = 'neutral', children }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') return <S2StatusLight variant={variant}>{children}</S2StatusLight>;
  const colors = {
    positive: '#10b981',
    negative: '#ef4444',
    notice: '#f59e0b',
    informative: '#3b82f6',
    neutral: '#94a3b8'
  };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: '9999px',
          backgroundColor: colors[variant] || colors.neutral,
          display: 'inline-block'
        }}
      />
      {children}
    </span>
  );
}

export function ProgressBar({ value = 0, label, 'aria-label': ariaLabel, styles }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') {
    return <S2ProgressBar value={value} label={label} aria-label={ariaLabel} styles={styles} />;
  }
  if (uiTheme === 'material') {
    return (
      <div className={styles || undefined} style={{ width: '100%' }}>
        <MuiLinearProgress variant="determinate" value={Math.min(100, Math.max(0, Number(value) || 0))} sx={{ height: 6, borderRadius: 4 }} />
      </div>
    );
  }
  return (
    <div className={styles || undefined} style={{ width: '100%' }}>
      <FluentProgressBar value={Math.min(1, Math.max(0, (Number(value) || 0) / 100))} />
    </div>
  );
}

export function InlineAlert({ variant = 'informative', children }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') return <S2InlineAlert variant={variant}>{children}</S2InlineAlert>;
  if (uiTheme === 'material') {
    const sev = variant === 'negative' ? 'error' : variant === 'notice' ? 'warning' : variant === 'positive' ? 'success' : 'info';
    return <MuiAlert severity={sev}>{children}</MuiAlert>;
  }
  const intent = variant === 'negative' ? 'error' : variant === 'notice' ? 'warning' : variant === 'positive' ? 'success' : 'info';
  return <FluentMessageBar intent={intent}>{children}</FluentMessageBar>;
}

export function FileTrigger({ children, acceptedFileTypes, allowsMultiple, onSelect }) {
  const { uiTheme } = useDesignTheme();
  const inputRef = useRef(null);

  if (uiTheme === 'stock') {
    return (
      <S2FileTrigger acceptedFileTypes={acceptedFileTypes} allowsMultiple={allowsMultiple} onSelect={onSelect}>
        {children}
      </S2FileTrigger>
    );
  }

  const accept = Array.isArray(acceptedFileTypes) ? acceptedFileTypes.join(',') : undefined;
  const triggerChild = React.isValidElement(children)
    ? React.cloneElement(children, {
        onPress: (e) => {
          children.props.onPress?.(e);
          inputRef.current?.click();
        },
        onClick: (e) => {
          children.props.onClick?.(e);
          inputRef.current?.click();
        }
      })
    : children;

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={Boolean(allowsMultiple)}
        style={{ display: 'none' }}
        onChange={(e) => {
          const files = e.target.files;
          if (files && files.length > 0) onSelect?.(files);
          e.target.value = '';
        }}
      />
      {triggerChild}
    </>
  );
}
