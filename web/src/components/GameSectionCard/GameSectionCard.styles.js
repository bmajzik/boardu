import { Box } from '@mui/material'
import { styled } from '@mui/material/styles'

export const SwipeContainer = styled(Box)({
  position: 'relative',
  height: '100%',
  touchAction: 'pan-y',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  cursor: 'grab',
  outline: 'none',
})

export const OverscrollEmoji = styled(Box)(({ overscrollSide }) => ({
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  ...(overscrollSide === 'start' ? { left: 0 } : { right: 0 }),
  zIndex: 10,
  pointerEvents: 'none',
  fontSize: 40,
}))
