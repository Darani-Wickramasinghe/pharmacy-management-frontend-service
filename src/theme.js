import { createTheme } from '@mui/material/styles'

const PRIMARY = '#0b6fb8'
const BORDER = '#e3ecf3'

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: PRIMARY, dark: '#085a96', light: '#e6f2fb' },
    secondary: { main: '#0ea5a4' },
    success: { main: '#16a34a' },
    warning: { main: '#f59e0b' },
    error: { main: '#e11d48' },
    background: { default: '#f3f8fc', paper: '#ffffff' },
    text: { primary: '#0f2233', secondary: '#5b7083' },
    divider: BORDER,
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Inter Variable", Inter, system-ui, sans-serif',
    h4: { fontWeight: 800, letterSpacing: '-0.02em' },
    h5: { fontWeight: 800, letterSpacing: '-0.02em' },
    h6: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { WebkitFontSmoothing: 'antialiased' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 10, paddingInline: 18 },
        sizeLarge: { paddingBlock: 11 },
      },
      variants: [
        {
          props: { variant: 'contained', color: 'primary' },
          style: {
            background: `linear-gradient(135deg, ${PRIMARY} 0%, #1a8bd6 100%)`,
            '&:hover': {
              background: `linear-gradient(135deg, #085a96 0%, ${PRIMARY} 100%)`,
            },
            '&.Mui-disabled': {
              background: '#e3ecf3',
            },
          },
        },
      ],
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: { borderColor: BORDER },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: `1px solid ${BORDER}`,
          boxShadow: '0 1px 2px rgba(15, 34, 51, 0.04)',
        },
      },
    },
    MuiTextField: { defaultProps: { variant: 'outlined', size: 'medium' } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: 10, backgroundColor: '#fff' },
      },
    },
    MuiTableContainer: { styleOverrides: { root: { borderRadius: 14 } } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px solid ${BORDER}`, paddingBlock: 12 },
        head: {
          backgroundColor: '#f1f7fc',
          color: '#47607a',
          fontWeight: 700,
          fontSize: 12,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: { '&:last-child td': { borderBottom: 0 } },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 20 } },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { fontWeight: 800, paddingBottom: 8 } },
    },
    MuiTab: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiTooltip: { defaultProps: { arrow: true } },
  },
})
