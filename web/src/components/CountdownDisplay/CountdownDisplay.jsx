import { Box, Typography, Grow, Zoom, keyframes } from '@mui/material'

const createPulseAnimation = () =>
  keyframes`
    0%, 100% { transform: scale(0.8); opacity: 0.7; }
    50% { transform: scale(1.3); opacity: 1; }
  `

export const pulse = createPulseAnimation()

export default function CountdownDisplay({ countdown, showMessage, message }) {
  if (showMessage) {
    return (
      <Grow in timeout={1500} style={{ transformOrigin: 'center' }}>
        <Typography variant="h7" sx={{ fontWeight: 700 }}>
          {message}
        </Typography>
      </Grow>
    )
  }

  if (countdown > 0) {
    return (
      <Zoom in key={countdown} timeout={300}>
        <Typography
          variant="h1"
          sx={{ color: 'primary.main', animation: `${pulse} 1s ease-in-out` }}
        >
          {countdown}
        </Typography>
      </Zoom>
    )
  }

  return <Box />
}
