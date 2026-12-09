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
  /** Stage chip colours: text on a tinted background. */
  stage: {
    Applied: { color: '#344054', background: '#f2f4f7' },
    Screen: { color: '#175cd3', background: '#eff8ff' },
    Interview: { color: '#6941c6', background: '#f4f3ff' },
    Offer: { color: '#b54708', background: '#fffaeb' },
    Hired: { color: '#067647', background: '#ecfdf3' },
    Rejected: { color: '#b42318', background: '#fef3f2' },
    Withdrawn: { color: '#475467', background: '#eaecf0' },
  },
  space: (n: number) => `${n * 4}px`,
  radius: '8px',
  font: {
    family: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    size: { sm: '13px', md: '15px', lg: '20px', xl: '28px' },
  },
} as const
