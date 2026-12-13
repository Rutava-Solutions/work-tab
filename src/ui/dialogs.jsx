import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Content as S2Content,
  Dialog as S2Dialog,
  DialogContainer as S2DialogContainer,
  Footer as S2Footer,
  Heading as S2Heading,
  Provider as S2Provider,
  Tab as S2Tab,
  TabList as S2TabList,
  Tabs as S2Tabs,
  ToastContainer as S2ToastContainer
} from '@react-spectrum/s2';
import MuiAlert from '@mui/material/Alert';
import MuiDialog from '@mui/material/Dialog';
import MuiDialogActions from '@mui/material/DialogActions';
import MuiDialogContent from '@mui/material/DialogContent';
import MuiDialogTitle from '@mui/material/DialogTitle';
import MuiIconButton from '@mui/material/IconButton';
import MuiSnackbar from '@mui/material/Snackbar';
import MuiTab from '@mui/material/Tab';
import MuiTabs from '@mui/material/Tabs';
import MuiCloseIcon from '@mui/icons-material/CloseRounded';
import { ThemeProvider as MuiThemeProvider, createTheme as createMuiTheme } from '@mui/material/styles';
import {
  Button as FluentButton,
  Dialog as FluentDialog,
  DialogActions as FluentDialogActions,
  DialogBody as FluentDialogBody,
  DialogContent as FluentDialogContent,
  DialogSurface as FluentDialogSurface,
  DialogTitle as FluentDialogTitle,
  FluentProvider,
  Tab as FluentTab,
  TabList as FluentTabList,
  Toast as FluentToast,
  ToastTitle as FluentToastTitle,
  Toaster as FluentToaster,
  useId as useFluentId,
  useToastController,
  webDarkTheme,
  webLightTheme
} from '@fluentui/react-components';
import { DismissRegular as FluentDismissIcon } from '@fluentui/react-icons';
import {
  DesignThemeProvider,
  setGlobalUiTheme,
  subscribeCustomToasts,
  useDesignTheme
} from './ThemeContext.jsx';

export function Provider({
  children,
  uiTheme = 'stock',
  colorScheme,
  background = 'layer-1',
  styles
}) {
  const isDark =
    colorScheme === 'dark' ||
    (colorScheme === undefined &&
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-color-scheme: dark)')?.matches));

  useEffect(() => {
    setGlobalUiTheme(uiTheme);
  }, [uiTheme]);

  const muiTheme = useMemo(
    () =>
      createMuiTheme({
        palette: {
          mode: isDark ? 'dark' : 'light',
          primary: {
            main: isDark ? '#a6e22e' : '#447a00',
            contrastText: isDark ? '#191a15' : '#ffffff'
          },
          secondary: {
            main: isDark ? '#66d9ef' : '#007a94',
            contrastText: isDark ? '#14191b' : '#ffffff'
          },
          error: {
            main: isDark ? '#f92672' : '#d1175a',
            contrastText: '#ffffff'
          },
          warning: {
            main: isDark ? '#fd971f' : '#b85c00',
            contrastText: isDark ? '#191a15' : '#ffffff'
          },
          info: {
            main: isDark ? '#66d9ef' : '#007a94',
            contrastText: isDark ? '#14191b' : '#ffffff'
          },
          success: {
            main: isDark ? '#a6e22e' : '#447a00',
            contrastText: isDark ? '#191a15' : '#ffffff'
          },
          background: {
            default: isDark ? '#1e1f1c' : '#f4f3ec',
            paper: isDark ? '#272822' : '#ffffff'
          },
          text: {
            primary: isDark ? '#f8f8f2' : '#272822',
            secondary: isDark ? '#c4c1b2' : '#555346'
          },
          divider: isDark ? '#49483e' : '#d5d2c1'
        },
        shape: { borderRadius: 12 },
        typography: {
          fontFamily: '"Roboto", "Google Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        },
        components: {
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: 'none',
                borderColor: isDark ? '#49483e' : '#d5d2c1'
              }
            }
          },
          MuiOutlinedInput: {
            styleOverrides: {
              root: {
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(248, 248, 242, 0.03)' : '#ffffff',
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: isDark ? '#545348' : '#c6c3b0'
                },
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: isDark ? '#989583' : '#7a7766'
                },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: isDark ? '#a6e22e' : '#447a00',
                  borderWidth: 2
                }
              },
              input: {
                color: isDark ? '#f8f8f2' : '#272822',
                '&::placeholder': {
                  color: isDark ? '#a4a190' : '#706d5e',
                  opacity: 1
                }
              }
            }
          },
          MuiInputLabel: {
            styleOverrides: {
              root: {
                color: isDark ? '#c8c5b6' : '#555346',
                '&.Mui-focused': {
                  color: isDark ? '#a6e22e' : '#447a00'
                }
              }
            }
          },
          MuiFormLabel: {
            styleOverrides: {
              root: {
                color: isDark ? '#d8d5c6' : '#454337',
                '&.Mui-focused': {
                  color: isDark ? '#a6e22e' : '#447a00'
                }
              }
            }
          },
          MuiButton: {
            styleOverrides: {
              outlined: {
                borderColor: isDark ? '#5a594d' : '#c2bfac',
                color: isDark ? '#f8f8f2' : '#272822',
                '&:hover': {
                  borderColor: isDark ? '#8c8a79' : '#7a7766',
                  backgroundColor: isDark ? 'rgba(248, 248, 242, 0.07)' : 'rgba(39, 40, 34, 0.05)'
                }
              },
              text: {
                color: isDark ? '#e6e4d8' : '#272822',
                '&:hover': {
                  backgroundColor: isDark ? 'rgba(248, 248, 242, 0.08)' : 'rgba(39, 40, 34, 0.06)'
                }
              }
            }
          },
          MuiDivider: {
            styleOverrides: {
              root: {
                borderColor: isDark ? '#49483e' : '#dcd9c8'
              }
            }
          },
          MuiMenu: {
            styleOverrides: {
              paper: {
                border: isDark ? '1px solid #49483e' : '1px solid #d5d2c1',
                backgroundColor: isDark ? '#2d2e27' : '#ffffff'
              }
            }
          }
        }
      }),
    [isDark]
  );

  if (uiTheme === 'material') {
    return (
      <DesignThemeProvider uiTheme="material" isDark={isDark}>
        <MuiThemeProvider theme={muiTheme}>
          <div
            data-color-scheme={isDark ? 'dark' : 'light'}
            data-background={background}
            className={styles || undefined}
            style={{
              minHeight: '100vh',
              color: isDark ? '#f8f8f2' : '#272822',
              '--s2-container-bg': isDark ? '#1e1f1c' : '#f4f3ec'
            }}
          >
            {children}
          </div>
        </MuiThemeProvider>
      </DesignThemeProvider>
    );
  }

  if (uiTheme === 'fluent') {
    return (
      <DesignThemeProvider uiTheme="fluent" isDark={isDark}>
        <FluentProvider
          theme={isDark ? webDarkTheme : webLightTheme}
          style={{ background: 'transparent', minHeight: '100vh' }}
        >
          <div
            data-color-scheme={isDark ? 'dark' : 'light'}
            data-background={background}
            className={styles || undefined}
            style={{
              minHeight: '100vh',
              '--s2-container-bg': isDark ? '#1c1d20' : '#f3f5f8'
            }}
          >
            {children}
          </div>
        </FluentProvider>
      </DesignThemeProvider>
    );
  }

  return (
    <DesignThemeProvider uiTheme="stock" isDark={isDark}>
      <S2Provider background={background} colorScheme={colorScheme} styles={styles}>
        {children}
      </S2Provider>
    </DesignThemeProvider>
  );
}

function CustomToastHost({ uiTheme }) {
  const [toast, setToast] = useState(null);
  const toasterId = useFluentId('wt-toaster');
  const { dispatchToast } = useToastController(toasterId);

  useEffect(() => {
    return subscribeCustomToasts((item) => {
      if (uiTheme === 'fluent') {
        const intent =
          item.severity === 'success'
            ? 'success'
            : item.severity === 'error'
            ? 'error'
            : 'info';
        dispatchToast(
          <FluentToast>
            <FluentToastTitle>{item.message}</FluentToastTitle>
          </FluentToast>,
          { intent, timeout: item.timeout || 2600 }
        );
      } else {
        setToast(item);
      }
    });
  }, [uiTheme, dispatchToast]);

  if (uiTheme === 'fluent') {
    return <FluentToaster toasterId={toasterId} position="bottom" />;
  }

  return (
    <MuiSnackbar
      open={Boolean(toast)}
      autoHideDuration={toast?.timeout || 2600}
      onClose={() => setToast(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <MuiAlert
        onClose={() => setToast(null)}
        severity={toast?.severity === 'neutral' ? 'info' : toast?.severity || 'info'}
        variant="filled"
        sx={{ borderRadius: 99, fontWeight: 600 }}
      >
        {toast?.message}
      </MuiAlert>
    </MuiSnackbar>
  );
}

export function ToastContainer({ placement = 'bottom' }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') return <S2ToastContainer placement={placement} />;
  return <CustomToastHost uiTheme={uiTheme} />;
}

const TabsContext = createContext({ selectedKey: '', onSelectionChange: null });

export function Tabs({ selectedKey, onSelectionChange, density = 'compact', children, ...rest }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') {
    return (
      <S2Tabs density={density} selectedKey={selectedKey} onSelectionChange={onSelectionChange} {...rest}>
        {children}
      </S2Tabs>
    );
  }
  return (
    <TabsContext.Provider value={{ selectedKey: String(selectedKey ?? ''), onSelectionChange }}>
      <div aria-label={rest['aria-label']}>{children}</div>
    </TabsContext.Provider>
  );
}

export function Tab({ children, ...rest }) {
  return <S2Tab {...rest}>{children}</S2Tab>;
}

export function TabList({ children }) {
  const { uiTheme, isDark } = useDesignTheme();
  const { selectedKey, onSelectionChange } = useContext(TabsContext);

  if (uiTheme === 'stock') {
    return <S2TabList>{children}</S2TabList>;
  }

  const items = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    items.push({
      id: String(child.props?.id ?? child.key ?? ''),
      content: child.props?.children
    });
  });

  if (uiTheme === 'material') {
    return (
      <MuiTabs
        value={items.some((i) => i.id === selectedKey) ? selectedKey : false}
        onChange={(_, val) => onSelectionChange?.(String(val))}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          minHeight: 42,
          '& .MuiTab-root': {
            textTransform: 'none',
            minHeight: 38,
            fontWeight: 600,
            fontSize: 13,
            borderRadius: '9999px',
            paddingInline: 1.5,
            marginRight: 0.75,
            color: isDark ? '#d6d3c4' : '#4a483c',
            border: '1px solid transparent',
            transition: 'all 150ms ease',
            '&:hover': {
              color: isDark ? '#f8f8f2' : '#272822',
              backgroundColor: isDark ? 'rgba(248, 248, 242, 0.06)' : 'rgba(39, 40, 34, 0.05)'
            },
            '& svg': { width: 16, height: 16 }
          },
          '& .MuiTabs-indicator': { display: 'none' },
          '& .MuiTab-root.Mui-selected': {
            color: isDark ? '#a6e22e' : '#356100',
            backgroundColor: isDark ? 'rgba(166, 226, 46, 0.14)' : 'rgba(68, 122, 0, 0.12)',
            borderColor: isDark ? 'rgba(166, 226, 46, 0.42)' : 'rgba(68, 122, 0, 0.36)'
          }
        }}
      >
        {items.map((item) => (
          <MuiTab
            key={item.id}
            value={item.id}
            label={
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {item.content}
              </span>
            }
          />
        ))}
      </MuiTabs>
    );
  }

  return (
    <FluentTabList
      size="small"
      selectedValue={selectedKey}
      onTabSelect={(_, data) => onSelectionChange?.(String(data.value))}
      style={{ overflowX: 'auto', paddingBottom: 2 }}
    >
      {items.map((item) => (
        <FluentTab key={item.id} value={item.id}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {item.content}
          </span>
        </FluentTab>
      ))}
    </FluentTabList>
  );
}

const DialogDismissContext = createContext(null);

export function DialogContainer({ onDismiss, children }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') {
    return <S2DialogContainer onDismiss={onDismiss}>{children}</S2DialogContainer>;
  }
  return <DialogDismissContext.Provider value={onDismiss}>{children}</DialogDismissContext.Provider>;
}

export function Heading({ children, slot, styles, UNSAFE_style }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') {
    return (
      <S2Heading slot={slot} styles={styles} UNSAFE_style={UNSAFE_style}>
        {children}
      </S2Heading>
    );
  }
  return (
    <span className={styles || undefined} style={UNSAFE_style}>
      {children}
    </span>
  );
}

export function Content({ children, styles, UNSAFE_style }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') {
    return (
      <S2Content styles={styles} UNSAFE_style={UNSAFE_style}>
        {children}
      </S2Content>
    );
  }
  return (
    <div className={styles || undefined} style={UNSAFE_style}>
      {children}
    </div>
  );
}

export function Footer({ children }) {
  const { uiTheme } = useDesignTheme();
  if (uiTheme === 'stock') return <S2Footer>{children}</S2Footer>;
  return <>{children}</>;
}

export function Dialog({ children, size = 'M', isDismissible = true, role }) {
  const { uiTheme, isDark } = useDesignTheme();
  const onDismiss = useContext(DialogDismissContext);

  if (uiTheme === 'stock') {
    return (
      <S2Dialog size={size} isDismissible={isDismissible} role={role}>
        {children}
      </S2Dialog>
    );
  }

  let headingContent = null;
  let bodyContent = [];
  let footerContent = null;

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) {
      if (child != null && child !== false) bodyContent.push(child);
      return;
    }
    if (child.type === Heading) headingContent = child.props.children;
    else if (child.type === Content) bodyContent.push(child);
    else if (child.type === Footer) footerContent = child.props.children;
    else bodyContent.push(child);
  });

  if (uiTheme === 'material') {
    const maxW = size === 'XL' ? 'lg' : size === 'L' ? 'md' : size === 'S' ? 'xs' : 'sm';
    return (
      <MuiDialog
        open
        onClose={isDismissible ? () => onDismiss?.() : undefined}
        maxWidth={maxW}
        fullWidth
        scroll="paper"
        slotProps={{
          paper: {
            role: role || 'dialog',
            'data-color-scheme': isDark ? 'dark' : 'light',
            sx: {
              borderRadius: '20px',
              backgroundImage: 'none',
              backgroundColor: isDark ? '#272822' : '#ffffff',
              color: isDark ? '#f8f8f2' : '#272822',
              border: isDark ? '1px solid #49483e' : '1px solid #d5d2c1',
              '--s2-container-bg': isDark ? '#272822' : '#ffffff',
              boxShadow: isDark
                ? '0 24px 64px rgba(0, 0, 0, 0.65)'
                : '0 20px 50px rgba(39, 40, 34, 0.16)'
            }
          }
        }}
      >
        {headingContent && (
          <MuiDialogTitle
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
              fontWeight: 700,
              fontSize: 18,
              color: isDark ? '#f8f8f2' : '#272822',
              borderBottom: isDark ? '1px solid #3c3b32' : '1px solid #eceae0',
              py: 1.75,
              px: 3
            }}
          >
            <span>{headingContent}</span>
            {isDismissible && onDismiss && (
              <MuiIconButton
                size="small"
                aria-label="Close"
                onClick={() => onDismiss()}
                sx={{ color: isDark ? '#c4c1b2' : '#555346' }}
              >
                <MuiCloseIcon fontSize="small" />
              </MuiIconButton>
            )}
          </MuiDialogTitle>
        )}
        <MuiDialogContent sx={{ paddingTop: '20px !important', pb: 2.5, px: 3 }}>{bodyContent}</MuiDialogContent>
        {footerContent && (
          <MuiDialogActions
            sx={{
              px: 3,
              py: 2,
              borderTop: isDark ? '1px solid #3c3b32' : '1px solid #eceae0'
            }}
          >
            {footerContent}
          </MuiDialogActions>
        )}
      </MuiDialog>
    );
  }

  const fluentWidths = { S: 400, M: 560, L: 760, XL: 960 };
  return (
    <FluentDialog
      open
      modalType={role === 'alertdialog' ? 'alert' : 'modal'}
      onOpenChange={(_, data) => {
        if (!data.open && isDismissible) onDismiss?.();
      }}
    >
      <FluentDialogSurface
        role={role || 'dialog'}
        data-color-scheme={isDark ? 'dark' : 'light'}
        style={{
          width: '94vw',
          maxWidth: fluentWidths[size] || 560,
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          '--s2-container-bg': isDark ? '#292b30' : '#ffffff'
        }}
      >
        <FluentDialogBody style={{ display: 'flex', flexDirection: 'column', maxHeight: '82vh', gap: 12 }}>
          {headingContent && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <FluentDialogTitle>{headingContent}</FluentDialogTitle>
              {isDismissible && onDismiss && (
                <FluentButton
                  appearance="subtle"
                  size="small"
                  aria-label="Close"
                  onClick={() => onDismiss()}
                  icon={<FluentDismissIcon style={{ width: 18, height: 18 }} />}
                  style={{ minWidth: 32, height: 32, flexShrink: 0 }}
                />
              )}
            </div>
          )}
          <FluentDialogContent style={{ overflowY: 'auto', paddingRight: 4 }}>{bodyContent}</FluentDialogContent>
          {footerContent && <FluentDialogActions fluid>{footerContent}</FluentDialogActions>}
        </FluentDialogBody>
      </FluentDialogSurface>
    </FluentDialog>
  );
}
