export const theme = {
  color: {
    text: '#1a1a1a',
    muted: '#6b6b6b',
    border: '#e2e2e2',
    surface: '#ffffff',
    background: '#f6f6f4',
    ok: '#1f7a3a',
    warn: '#a15c00',
    danger: '#b42318',
  },
  space: (n: number) => `${n * 4}px`,
  radius: '8px',
  font: {
    family: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    size: { sm: '13px', md: '15px', lg: '20px', xl: '28px' },
  },
} as const
