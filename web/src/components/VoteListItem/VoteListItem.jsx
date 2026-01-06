import {
  Box,
  Typography,
  ListItem,
  ListItemText,
  Divider,
  Chip,
} from '@mui/material'

export default function VoteListItem({ voteCount, isLast }) {
  return (
    <>
      <ListItem>
        <ListItemText
          primary={
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                wordBreak: 'break-word',
              }}
            >
              <Typography variant="body1">{voteCount.playerName}</Typography>
              <Chip
                label={voteCount.votes}
                size="small"
                color="primary"
                sx={{ ml: 2 }}
              />
            </Box>
          }
        />
      </ListItem>
      {!isLast && <Divider />}
    </>
  )
}
