// ========== STYLE CONSTANTS ==========

export const containerSx = {
  position: 'relative',
  width: '100%',
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  userSelect: 'none',
  '&:focus': {
    outline: 'none',
  },
  '&:focus-visible': {
    outline: '2px solid',
    outlineColor: 'primary.main',
    outlineOffset: '2px',
  },
}

export const getWordSx = (isRevealed) => ({
  textAlign: 'center',
  px: 2,
  wordBreak: 'break-word',
  transition: 'filter 0.3s ease',
  filter: isRevealed ? 'none' : 'blur(20px)',
})

export const overlaySx = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  pointerEvents: 'none',
  zIndex: 10,
  backgroundColor: (theme) =>
    theme.palette.mode === 'dark'
      ? 'rgba(85, 69, 58, 0.4)'
      : 'rgba(198, 157, 121, 0.4)',
  backdropFilter: 'blur(2px)',
}

export const hintTextSx = {
  textAlign: 'center',
  fontWeight: 600,
  color: 'text.primary',
  textShadow: (theme) =>
    theme.palette.mode === 'dark'
      ? '0 2px 8px rgba(0,0,0,0.6)'
      : '0 2px 8px rgba(0,0,0,0.3)',
}
