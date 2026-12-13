import React from 'react';
import { CalendarDate, CalendarDateTime, getLocalTimeZone, today } from '@internationalized/date';
import {
  Calendar as S2Calendar,
  Checkbox as S2Checkbox,
  DatePicker as S2DatePicker,
  Picker as S2Picker,
  PickerItem as S2PickerItem,
  Radio as S2Radio,
  RadioGroup as S2RadioGroup,
  SearchField as S2SearchField,
  SegmentedControl as S2SegmentedControl,
  SegmentedControlItem as S2SegmentedControlItem,
  Switch as S2Switch,
  TextArea as S2TextArea,
  TextField as S2TextField
} from '@react-spectrum/s2';
import MuiCheckbox from '@mui/material/Checkbox';
import MuiFormControl from '@mui/material/FormControl';
import MuiFormControlLabel from '@mui/material/FormControlLabel';
import MuiFormLabel from '@mui/material/FormLabel';
import MuiIconButton from '@mui/material/IconButton';
import MuiInputAdornment from '@mui/material/InputAdornment';
import MuiInputLabel from '@mui/material/InputLabel';
import MuiMenuItem from '@mui/material/MenuItem';
import MuiRadio from '@mui/material/Radio';
import MuiRadioGroup from '@mui/material/RadioGroup';
import MuiSelect from '@mui/material/Select';
import MuiSwitch from '@mui/material/Switch';
import MuiTextField from '@mui/material/TextField';
import MuiToggleButton from '@mui/material/ToggleButton';
import MuiToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import MuiChevronLeft from '@mui/icons-material/ChevronLeftRounded';
import MuiChevronRight from '@mui/icons-material/ChevronRightRounded';
import MuiCloseIcon from '@mui/icons-material/CloseRounded';
import MuiSearchIcon from '@mui/icons-material/SearchRounded';
import {
  Button as FluentButton,
  Checkbox as FluentCheckbox,
  Field as FluentField,
  Input as FluentInput,
  Radio as FluentRadio,
  RadioGroup as FluentRadioGroup,
  Select as FluentSelect,
  Switch as FluentSwitch,
  Tab as FluentTab,
  TabList as FluentTabList,
  Textarea as FluentTextarea
} from '@fluentui/react-components';
import {
  ChevronLeftRegular,
  ChevronRightRegular,
  DismissRegular,
  SearchRegular
} from '@fluentui/react-icons';
import { useDesignTheme } from './ThemeContext.jsx';

function flattenElements(children) {
  const result = [];
  React.Children.forEach(children, (child) => {
    if (!child) return;
    if (Array.isArray(child)) {
      result.push(...flattenElements(child));
    } else if (React.isValidElement(child)) {
      if (child.type === React.Fragment) {
        result.push(...flattenElements(child.props.children));
      } else {
        result.push(child);
      }
    }
  });
  return result;
}

function extractPlainText(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractPlainText).join('');
  if (React.isValidElement(node)) return extractPlainText(node.props?.children);
  return '';
}

export function TextField({
  label,
  value = '',
  onChange,
  placeholder,
  type = 'text',
  isRequired = false,
  isDisabled = false,
  isReadOnly = false,
  autoFocus = false,
  isInvalid = false,
  errorMessage,
  onKeyDown,
  onBlur,
  onFocus,
  styles,
  UNSAFE_style,
  UNSAFE_className,
  ...rest
}) {
  const { uiTheme } = useDesignTheme();

  if (uiTheme === 'stock') {
    return (
      <S2TextField
        label={label}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        type={type}
        isRequired={isRequired}
        isDisabled={isDisabled}
        isReadOnly={isReadOnly}
        autoFocus={autoFocus}
        isInvalid={isInvalid}
        errorMessage={errorMessage}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        onFocus={onFocus}
        styles={styles}
        UNSAFE_style={UNSAFE_style}
        UNSAFE_className={UNSAFE_className}
        {...rest}
      />
    );
  }

  if (uiTheme === 'material') {
    const hasExplicitSizing = Boolean(styles || UNSAFE_style?.width);
    return (
      <MuiTextField
        size="small"
        fullWidth={!hasExplicitSizing}
        variant="outlined"
        label={label || undefined}
        placeholder={placeholder}
        type={type}
        required={isRequired}
        disabled={isDisabled}
        autoFocus={autoFocus}
        error={Boolean(isInvalid || errorMessage)}
        helperText={errorMessage || undefined}
        value={value ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        onFocus={onFocus}
        className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined}
        style={UNSAFE_style}
        slotProps={{
          input: { readOnly: isReadOnly },
          inputLabel: { shrink: Boolean(label) && type === 'date' ? true : undefined },
          htmlInput: { 'aria-label': rest['aria-label'] }
        }}
      />
    );
  }

  return (
    <FluentField
      label={label}
      required={isRequired}
      validationState={isInvalid || errorMessage ? 'error' : undefined}
      validationMessage={errorMessage}
      className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined}
      style={{ width: styles || UNSAFE_style?.width ? undefined : '100%', minWidth: 0, ...UNSAFE_style }}
    >
      <FluentInput
        type={type}
        placeholder={placeholder}
        disabled={isDisabled}
        readOnly={isReadOnly}
        autoFocus={autoFocus}
        value={String(value ?? '')}
        onChange={(_, data) => onChange?.(data.value)}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        onFocus={onFocus}
        aria-label={rest['aria-label']}
        style={{ width: '100%' }}
      />
    </FluentField>
  );
}

export function TextArea({
  label,
  value = '',
  onChange,
  placeholder,
  isRequired = false,
  isDisabled = false,
  isReadOnly = false,
  onKeyDown,
  styles,
  UNSAFE_style,
  UNSAFE_className,
  ...rest
}) {
  const { uiTheme } = useDesignTheme();

  if (uiTheme === 'stock') {
    return (
      <S2TextArea
        label={label}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        isRequired={isRequired}
        isDisabled={isDisabled}
        isReadOnly={isReadOnly}
        onKeyDown={onKeyDown}
        styles={styles}
        UNSAFE_style={UNSAFE_style}
        UNSAFE_className={UNSAFE_className}
        {...rest}
      />
    );
  }

  if (uiTheme === 'material') {
    return (
      <MuiTextField
        multiline
        minRows={4}
        maxRows={8}
        fullWidth
        size="small"
        variant="outlined"
        label={label || undefined}
        placeholder={placeholder}
        required={isRequired}
        disabled={isDisabled}
        value={value ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={onKeyDown}
        className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined}
        style={UNSAFE_style}
        slotProps={{
          input: { readOnly: isReadOnly },
          htmlInput: { 'aria-label': rest['aria-label'] }
        }}
      />
    );
  }

  return (
    <FluentField
      label={label}
      required={isRequired}
      className={[styles, UNSAFE_className].filter(Boolean).join(' ') || undefined}
      style={UNSAFE_style}
    >
      <FluentTextarea
        resize="vertical"
        rows={5}
        placeholder={placeholder}
        disabled={isDisabled}
        readOnly={isReadOnly}
        value={String(value ?? '')}
        onChange={(_, data) => onChange?.(data.value)}
        onKeyDown={onKeyDown}
        aria-label={rest['aria-label']}
        style={{ width: '100%' }}
      />
    </FluentField>
  );
}

export const SearchField = React.forwardRef(function SearchField(
  { value = '', onChange, onSubmit, onFocus, placeholder, label, size = 'M', styles, UNSAFE_style, ...rest },
  ref
) {
  const { uiTheme } = useDesignTheme();

  if (uiTheme === 'stock') {
    return (
      <S2SearchField
        ref={ref}
        size={size}
        label={label}
        value={value}
        onChange={onChange}
        onSubmit={onSubmit}
        onFocus={onFocus}
        placeholder={placeholder}
        styles={styles}
        UNSAFE_style={UNSAFE_style}
        {...rest}
      />
    );
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && onSubmit) {
      e.preventDefault();
      onSubmit(value);
    }
  };

  if (uiTheme === 'material') {
    return (
      <MuiTextField
        inputRef={ref}
        size="small"
        fullWidth={!styles}
        variant="outlined"
        label={label || undefined}
        placeholder={placeholder}
        value={value ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        onFocus={onFocus}
        onKeyDown={handleKeyDown}
        className={styles || undefined}
        style={UNSAFE_style}
        sx={{
          flex: styles ? '1 1 220px' : undefined,
          minWidth: 0,
          '& .MuiOutlinedInput-root': { borderRadius: '9999px' }
        }}
        slotProps={{
          htmlInput: { 'aria-label': rest['aria-label'] },
          input: {
            startAdornment: <InputAdornmentSearch />,
            endAdornment: value ? (
              <MuiInputAdornment position="end">
                <MuiIconButton size="small" aria-label="Clear search" onClick={() => onChange?.('')}>
                  <MuiCloseIcon sx={{ fontSize: 16 }} />
                </MuiIconButton>
              </MuiInputAdornment>
            ) : null
          }
        }}
      />
    );
  }

  return (
    <FluentInput
      ref={ref}
      type="search"
      placeholder={placeholder}
      value={String(value ?? '')}
      onChange={(_, data) => onChange?.(data.value)}
      onFocus={onFocus}
      onKeyDown={handleKeyDown}
      className={styles || undefined}
      style={{
        minWidth: 0,
        width: styles ? undefined : '100%',
        flex: styles ? '1 1 220px' : undefined,
        ...UNSAFE_style
      }}
      aria-label={rest['aria-label']}
      contentBefore={<SearchRegular style={{ width: 16, height: 16, opacity: 0.78 }} />}
      contentAfter={
        value ? (
          <FluentButton
            appearance="transparent"
            size="small"
            aria-label="Clear search"
            onClick={() => onChange?.('')}
            style={{ minWidth: 22, padding: 2 }}
            icon={<DismissRegular style={{ width: 14, height: 14 }} />}
          />
        ) : undefined
      }
    />
  );
});

function InputAdornmentSearch() {
  return (
    <MuiInputAdornment position="start">
      <MuiSearchIcon sx={{ fontSize: 18, opacity: 0.78 }} />
    </MuiInputAdornment>
  );
}

export function PickerItem({ children, ...rest }) {
  return <S2PickerItem {...rest}>{children}</S2PickerItem>;
}

export function Picker({
  label,
  selectedKey,
  onSelectionChange,
  isDisabled = false,
  children,
  styles,
  UNSAFE_style,
  size = 'M',
  ...rest
}) {
  const { uiTheme } = useDesignTheme();

  if (uiTheme === 'stock') {
    return (
      <S2Picker
        label={label}
        selectedKey={selectedKey}
        onSelectionChange={onSelectionChange}
        isDisabled={isDisabled}
        styles={styles}
        UNSAFE_style={UNSAFE_style}
        size={size}
        {...rest}
      >
        {children}
      </S2Picker>
    );
  }

  const items = flattenElements(children).map((el) => ({
    id: String(el.props?.id ?? el.key ?? ''),
    label: extractPlainText(el.props?.children) || String(el.props?.id ?? '')
  }));

  if (uiTheme === 'material') {
    const labelId = `mui-lbl-${(label || rest['aria-label'] || 'picker').replace(/\W+/g, '')}`;
    const hasExplicitSizing = Boolean(styles || UNSAFE_style?.width);
    return (
      <MuiFormControl
        size="small"
        fullWidth={!hasExplicitSizing}
        disabled={isDisabled}
        className={styles || undefined}
        style={UNSAFE_style}
        sx={{ minWidth: 0, flexShrink: 0 }}
      >
        {label && <MuiInputLabel id={labelId}>{label}</MuiInputLabel>}
        <MuiSelect
          labelId={label ? labelId : undefined}
          label={label || undefined}
          value={selectedKey ?? ''}
          aria-label={rest['aria-label']}
          onChange={(e) => onSelectionChange?.(String(e.target.value))}
        >
          {items.map((item) => (
            <MuiMenuItem key={item.id} value={item.id}>
              {item.label}
            </MuiMenuItem>
          ))}
        </MuiSelect>
      </MuiFormControl>
    );
  }

  return (
    <FluentField label={label} className={styles || undefined} style={{ minWidth: 0, flexShrink: 0, ...UNSAFE_style }}>
      <FluentSelect
        disabled={isDisabled}
        value={String(selectedKey ?? '')}
        aria-label={rest['aria-label'] || label}
        onChange={(_, data) => onSelectionChange?.(data.value)}
        style={{ width: '100%' }}
      >
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </FluentSelect>
    </FluentField>
  );
}

export function SegmentedControlItem({ children, ...rest }) {
  return <S2SegmentedControlItem {...rest}>{children}</S2SegmentedControlItem>;
}

export function SegmentedControl({ selectedKey, onSelectionChange, children, size = 'M', ...rest }) {
  const { uiTheme } = useDesignTheme();

  if (uiTheme === 'stock') {
    return (
      <S2SegmentedControl selectedKey={selectedKey} onSelectionChange={onSelectionChange} size={size} {...rest}>
        {children}
      </S2SegmentedControl>
    );
  }

  const items = flattenElements(children).map((el) => ({
    id: String(el.props?.id ?? el.key ?? ''),
    content: el.props?.children
  }));

  if (uiTheme === 'material') {
    return (
      <MuiToggleButtonGroup
        exclusive
        size="small"
        value={selectedKey ?? ''}
        aria-label={rest['aria-label']}
        onChange={(_, val) => {
          if (val !== null && val !== undefined) onSelectionChange?.(String(val));
        }}
        sx={{
          flexWrap: 'wrap',
          '& .MuiToggleButton-root': {
            textTransform: 'none',
            fontWeight: 600,
            paddingInline: 1.5,
            paddingBlock: 0.5,
            gap: 0.75,
            '& svg': { width: 15, height: 15 }
          }
        }}
      >
        {items.map((item) => (
          <MuiToggleButton key={item.id} value={item.id}>
            {item.content}
          </MuiToggleButton>
        ))}
      </MuiToggleButtonGroup>
    );
  }

  return (
    <FluentTabList
      size="small"
      appearance="subtle"
      selectedValue={selectedKey ?? ''}
      aria-label={rest['aria-label']}
      onTabSelect={(_, data) => onSelectionChange?.(String(data.value))}
      style={{ flexWrap: 'wrap' }}
    >
      {items.map((item) => (
        <FluentTab key={item.id} value={item.id}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{item.content}</span>
        </FluentTab>
      ))}
    </FluentTabList>
  );
}

export function Switch({ children, isSelected = false, onChange, isDisabled = false }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') {
    return (
      <S2Switch isSelected={isSelected} onChange={onChange} isDisabled={isDisabled}>
        {children}
      </S2Switch>
    );
  }
  if (uiTheme === 'material') {
    return (
      <MuiFormControlLabel
        control={<MuiSwitch checked={Boolean(isSelected)} disabled={isDisabled} onChange={(e) => onChange?.(e.target.checked)} />}
        label={children}
      />
    );
  }
  return (
    <FluentSwitch
      checked={Boolean(isSelected)}
      disabled={isDisabled}
      label={typeof children === 'string' ? children : <span>{children}</span>}
      onChange={(_, data) => onChange?.(data.checked)}
    />
  );
}

export function Checkbox({ children, isSelected = false, onChange, isDisabled = false, ...rest }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') {
    return (
      <S2Checkbox isSelected={isSelected} onChange={onChange} isDisabled={isDisabled} {...rest}>
        {children}
      </S2Checkbox>
    );
  }
  if (uiTheme === 'material') {
    const ctrl = (
      <MuiCheckbox
        size="small"
        checked={Boolean(isSelected)}
        disabled={isDisabled}
        onChange={(e) => onChange?.(e.target.checked)}
        inputProps={{ 'aria-label': rest['aria-label'] }}
      />
    );
    return children ? <MuiFormControlLabel control={ctrl} label={children} /> : ctrl;
  }
  return (
    <FluentCheckbox
      checked={Boolean(isSelected)}
      disabled={isDisabled}
      aria-label={rest['aria-label']}
      label={children}
      onChange={(_, data) => onChange?.(Boolean(data.checked))}
    />
  );
}

export function Radio({ children, value }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') return <S2Radio value={value}>{children}</S2Radio>;
  if (uiTheme === 'material') {
    return <MuiFormControlLabel value={value} control={<MuiRadio size="small" />} label={children} />;
  }
  return <FluentRadio value={value} label={children} />;
}

export function RadioGroup({ label, value, onChange, orientation = 'vertical', children }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') {
    return (
      <S2RadioGroup label={label} value={value} onChange={onChange} orientation={orientation}>
        {children}
      </S2RadioGroup>
    );
  }
  if (uiTheme === 'material') {
    return (
      <MuiFormControl>
        {label && <MuiFormLabel sx={{ fontSize: 13, fontWeight: 600, mb: 0.5 }}>{label}</MuiFormLabel>}
        <MuiRadioGroup row={orientation === 'horizontal'} value={value ?? ''} onChange={(e) => onChange?.(e.target.value)}>
          {children}
        </MuiRadioGroup>
      </MuiFormControl>
    );
  }
  return (
    <FluentField label={label}>
      <FluentRadioGroup
        layout={orientation === 'horizontal' ? 'horizontal' : 'vertical'}
        value={value ?? ''}
        onChange={(_, data) => onChange?.(data.value)}
      >
        {children}
      </FluentRadioGroup>
    </FluentField>
  );
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toDateTimeLocalStr(val) {
  if (!val || typeof val.year !== 'number') return '';
  const hh = typeof val.hour === 'number' ? pad2(val.hour) : '09';
  const mm = typeof val.minute === 'number' ? pad2(val.minute) : '00';
  return `${val.year}-${pad2(val.month)}-${pad2(val.day)}T${hh}:${mm}`;
}

export function DatePicker({ label, value, onChange, granularity = 'minute', styles, ...rest }) {
  const { uiTheme } = useDesignTheme();

  if (uiTheme === 'stock') {
    return (
      <S2DatePicker
        label={label}
        value={value}
        onChange={onChange}
        granularity={granularity}
        styles={styles}
        {...rest}
      />
    );
  }

  const inputType = granularity === 'day' ? 'date' : 'datetime-local';
  const strVal =
    inputType === 'date' && value?.year
      ? `${value.year}-${pad2(value.month)}-${pad2(value.day)}`
      : toDateTimeLocalStr(value);

  const handleNativeChange = (raw) => {
    if (!raw || !onChange) return;
    const [datePart, timePart = '09:00'] = raw.split('T');
    const [y, m, d] = datePart.split('-').map(Number);
    if (!y || !m || !d) return;
    if (inputType === 'date') {
      onChange(new CalendarDate(y, m, d));
    } else {
      const [hh = 9, mm = 0] = timePart.split(':').map(Number);
      onChange(new CalendarDateTime(y, m, d, hh, mm));
    }
  };

  if (uiTheme === 'material') {
    return (
      <MuiTextField
        size="small"
        fullWidth
        type={inputType}
        label={label || undefined}
        value={strVal}
        onChange={(e) => handleNativeChange(e.target.value)}
        className={styles || undefined}
        slotProps={{
          inputLabel: { shrink: true },
          htmlInput: { 'aria-label': rest['aria-label'] || label }
        }}
      />
    );
  }

  return (
    <FluentField label={label} className={styles || undefined}>
      <FluentInput
        type={inputType}
        value={strVal}
        onChange={(_, data) => handleNativeChange(data.value)}
        aria-label={rest['aria-label'] || label}
        style={{ width: '100%' }}
      />
    </FluentField>
  );
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function Calendar({ value, onChange, 'aria-label': ariaLabel = 'Monthly calendar', fullWidth = false }) {
  const { uiTheme } = useDesignTheme();

  if (uiTheme === 'stock') {
    return (
      <S2Calendar
        aria-label={ariaLabel}
        value={value}
        onChange={onChange}
        UNSAFE_className={fullWidth ? 'wt-s2-calendar-full' : undefined}
        UNSAFE_style={fullWidth ? { width: '100%', maxWidth: '100%' } : undefined}
      />
    );
  }

  const fallback = today(getLocalTimeZone());
  const cur = value?.year ? value : fallback;
  const year = cur.year;
  const month = cur.month;
  const firstDow = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  const shiftMonth = (delta) => {
    const dt = new Date(year, month - 1 + delta, 1);
    onChange?.(new CalendarDate(dt.getFullYear(), dt.getMonth() + 1, 1));
  };

  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const NavBtn = uiTheme === 'material' ? MuiIconButton : FluentButton;

  return (
    <div aria-label={ariaLabel} style={{ width: '100%', userSelect: 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: fullWidth ? 12 : 8 }}>
        <NavBtn size="small" appearance="subtle" aria-label="Previous" onClick={() => shiftMonth(-1)}>
          {uiTheme === 'material' ? (
            <MuiChevronLeft sx={{ fontSize: 18 }} />
          ) : (
            <ChevronLeftRegular style={{ width: 16, height: 16 }} />
          )}
        </NavBtn>
        <strong style={{ fontSize: fullWidth ? 15 : 13.5 }}>
          {MONTH_NAMES[month - 1]} {year}
        </strong>
        <NavBtn size="small" appearance="subtle" aria-label="Next" onClick={() => shiftMonth(1)}>
          {uiTheme === 'material' ? (
            <MuiChevronRight sx={{ fontSize: 18 }} />
          ) : (
            <ChevronRightRegular style={{ width: 16, height: 16 }} />
          )}
        </NavBtn>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: fullWidth ? 4 : 2,
          rowGap: fullWidth ? 8 : 2,
          textAlign: 'center',
          width: '100%'
        }}
      >
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, idx) => (
          <span
            key={idx}
            style={{
              fontSize: fullWidth ? 12 : 11,
              fontWeight: 700,
              opacity: 0.65,
              paddingBlock: fullWidth ? 6 : 4
            }}
          >
            {wd}
          </span>
        ))}
        {cells.map((day, idx) => {
          if (!day) return <span key={`e_${idx}`} />;
          const isSelected = cur.day === day;
          if (uiTheme === 'material') {
            return (
              <MuiIconButton
                key={day}
                size="small"
                color={isSelected ? 'primary' : 'default'}
                onClick={() => onChange?.(new CalendarDate(year, month, day))}
                sx={{
                  width: fullWidth ? '100%' : 30,
                  maxWidth: fullWidth ? 42 : 30,
                  height: fullWidth ? 36 : 30,
                  borderRadius: fullWidth ? '10px' : '50%',
                  marginInline: 'auto',
                  fontSize: fullWidth ? 13 : 12,
                  fontWeight: isSelected ? 700 : 500,
                  bgcolor: isSelected ? 'primary.main' : 'transparent',
                  color: isSelected ? 'primary.contrastText' : 'inherit',
                  '&:hover': { bgcolor: isSelected ? 'primary.dark' : 'action.hover' }
                }}
              >
                {day}
              </MuiIconButton>
            );
          }
          return (
            <FluentButton
              key={day}
              size="small"
              appearance={isSelected ? 'primary' : 'subtle'}
              onClick={() => onChange?.(new CalendarDate(year, month, day))}
              style={{
                width: fullWidth ? '100%' : undefined,
                minWidth: fullWidth ? 0 : 28,
                maxWidth: fullWidth ? 42 : undefined,
                height: fullWidth ? 36 : 28,
                padding: 0,
                fontSize: fullWidth ? 13 : 12,
                marginInline: 'auto'
              }}
            >
              {day}
            </FluentButton>
          );
        })}
      </div>
    </div>
  );
}
