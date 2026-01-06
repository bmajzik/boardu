import { createTheme } from '@mui/material/styles'

export default function createAppTheme(mode = 'light') {
  const isDark = mode === 'dark'

  // ---- PALETTE (light/dark) ----
  const palette = {
    mode,
    primary: isDark
      ? { main: '#D4A574', contrastText: '#0F172A' }
      : { main: '#2C4C49', contrastText: '#ffffff' },
    secondary: { main: '#9c27b0' },
    background: isDark
      ? { default: '#241C15', paper: '#312620' }
      : { default: '#E2C7A6', paper: '#ffffff' },
    text: isDark
      ? { primary: '#EBD9C6', secondary: '#BCA998' }
      : { primary: '#0F172A', secondary: '#475569' },
    card: { primary: isDark ? '#55453A' : '#C69D79' },
    border: { primary: isDark ? '#6E5C4F' : '#3E2C23' },
    lightThemeIcon: '#FACC15',
  }

  // ---- TYPO/SHAPE/SPACING ----
  let theme = createTheme({
    palette,
    typography: {
      fontFamily:
        "'Fredoka', system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
      fontWeightRegular: 500,
      fontWeightMedium: 500,
      fontWeightBold: 700,
      h1: { fontWeight: 500, fontSize: 36 },
      h2: { fontWeight: 500, fontSize: 28 },
      h3: { fontWeight: 500, fontSize: 24 },
      h4: { fontWeight: 400, fontSize: 24 },
      h5: { fontWeight: 400, fontSize: 20, lineHeight: 1.6 },
      h6: { fontWeight: 500, fontSize: 18 },
      h7: { fontWeight: 500, fontSize: 16 },
      body1: { fontSize: 16, fontWeight: 500 },
      body2: { fontSize: 12, fontWeight: 300 },
      button: { textTransform: 'none', fontWeight: 500 },
    },
    shape: { borderRadius: 12 },
    spacing: 8,
  })

  // ---- COMPONENT OVERRIDES ----
  theme = createTheme({
    ...theme,
    components: {
      MuiSwitch: {
        styleOverrides: {
          root: {
            width: 46,
            height: 26,
            padding: 4,
          },
          switchBase: ({ theme }) => ({
            padding: 4,
            transition: theme.transitions.create(['transform'], {
              duration: 150,
            }),
            '&.Mui-checked': {
              transform: 'translateX(20px)',
              '& .MuiSwitch-thumb': {
                backgroundColor:
                  theme.palette.mode === 'dark' ? '#e2e8f0' : '#0f172a',
                borderColor:
                  theme.palette.mode === 'dark' ? '#94a3b8' : '#475569',
              },
              '& + .MuiSwitch-track': {
                backgroundColor:
                  theme.palette.mode === 'dark'
                    ? theme.palette.grey[600]
                    : theme.palette.grey[600],
                opacity: 1,
              },
            },
          }),
          thumb: {
            width: 20,
            height: 20,
            boxShadow: 'none',
          },
          track: ({ theme }) => ({
            borderRadius: 13,
            opacity: 1,
            backgroundColor:
              theme.palette.mode === 'dark'
                ? theme.palette.grey[400]
                : theme.palette.grey[400],
          }),
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            color: theme.palette.text.secondary,
            '&.Mui-focused': {
              color: theme.palette.text.primary,
            },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            height: 56,
            backgroundColor: theme.palette.background.default,
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor:
                theme.palette.border?.primary || theme.palette.divider,
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: theme.palette.border?.primary,
            },
          },
          notchedOutline: {
            borderWidth: 2,
            borderColor: theme.palette.border?.primary,
          },
          input: { paddingTop: 8, paddingBottom: 8 },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            backgroundColor: theme.palette.background.default,
            borderRadius: 12,
            border: `2px solid ${theme.palette.border?.primary}`,
            boxShadow: isDark
              ? '0 12px 28px rgba(0,0,0,0.5)'
              : '0 8px 24px rgba(0,0,0,0.25)',
            overflow: 'hidden',
          },
          list: { paddingTop: 4, paddingBottom: 4 },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            backgroundColor: 'transparent',
            color: theme.palette.text.primary,
            '&:hover': {
              backgroundColor: isDark
                ? 'rgba(255,255,255,0.06)'
                : theme.palette.action.hover,
            },
            '&.Mui-selected, &.Mui-selected:hover': {
              backgroundColor: isDark
                ? 'rgba(255,255,255,0.08)'
                : theme.palette.action.hover,
            },
          },
        },
      },
      MuiSelect: {
        styleOverrides: { icon: { color: theme.palette.text.primary } },
      },
      MuiCssBaseline: {
        styleOverrides: {
          'html, body, #redwood-app': {
            height: '100%',
            overscrollBehaviorX: 'none',
            overscrollBehaviorY: 'none',
          },
          'html, body': {
            overflow: 'hidden',
            touchAction: 'none',
          },
          body: {
            backgroundColor: theme.palette.background.default,
            color: theme.palette.text.primary,
          },
          '#redwood-app': { padding: '32px' },
        },
      },
      MuiButtonBase: { defaultProps: { disableRipple: true } },
      MuiButton: {
        defaultProps: { variant: 'contained', color: 'primary' },
        styleOverrides: {
          root: {
            paddingInline: theme.spacing(2),
            minHeight: 36,
          },
          contained: {
            '&:hover, &:active': { boxShadow: theme.shadows[7] },
          },
          containedPrimary: {
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
            '&:hover, &:active': {
              backgroundColor: theme.palette.primary.main,
            },
            '&.Mui-disabled': {
              backgroundColor: isDark ? '#6E5C4F' : '#9BA8A6',
              color: isDark ? '#BCA998' : '#ffffff',
              boxShadow: theme.shadows[7],
            },
          },
          text: {
            boxShadow: 'none',
            '&:hover, &:active': {
              backgroundColor: 'transparent',
              boxShadow: 'none',
            },
          },
          textPrimary: {
            color: theme.palette.primary.main,
            boxShadow: 'none',
            '&:hover, &:active': {
              backgroundColor: 'transparent',
              opacity: 0.8,
              boxShadow: 'none',
            },
            '&.Mui-disabled': {
              color: isDark ? '#6E5C4F' : '#9BA8A6',
              opacity: 0.5,
            },
          },
        },
      },
      MuiIconButton: {
        defaultProps: { variant: 'contained', color: 'primary' },
        styleOverrides: {
          root: { width: 36, height: 36 },
          colorPrimary: {
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
            '&:hover, &:active': {
              backgroundColor: theme.palette.primary.main,
              filter: isDark ? 'brightness(1.05)' : 'none',
            },
          },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: { root: { borderRadius: 12, backgroundImage: 'none' } },
      },

      MuiLink: { defaultProps: { underline: 'hover' } },
      MuiSvgIcon: {
        styleOverrides: {
          root: {
            fontSize: '1.2rem',
          },
        },
      },
    },
  })

  return theme
}
