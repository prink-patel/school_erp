export const colors = {
  surface: {
    canvas: '#F8FAFC',
    card: '#FFFFFF',
    subtle: '#F1F5F9',
    border: '#E2E8F0',
  },
  text: {
    primary: '#0F172A',
    secondary: '#475569',
    muted: '#64748B',
  },
  brand: {
    primary: '#4F46E5',
    primaryHover: '#4338CA',
    primarySoft: '#EEF2FF',
  },
  semantic: {
    success: '#059669',
    warning: '#D97706',
    danger: '#E11D48',
    info: '#0284C7',
  },
} as const;

export const radius = {
  sm: '6px',
  md: '10px',
  lg: '14px',
  full: '9999px',
} as const;

export const typography = {
  fontSans: 'Inter, system-ui, -apple-system, sans-serif',
  fontDisplay: '"Plus Jakarta Sans", Inter, sans-serif',
  fontMono: '"JetBrains Mono", monospace',
} as const;
