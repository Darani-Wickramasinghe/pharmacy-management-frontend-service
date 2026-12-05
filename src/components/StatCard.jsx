import { Box, Card, Typography } from '@mui/material'

export default function StatCard({
  label,
  value,
  icon,
  color,
  hint,
  onClick,
}

) {
  return (
    <Card
      onClick={onClick}
      sx={{
        p: 2.5,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform .15s, box-shadow .15s',
        '&:hover': onClick
          ? { transform: 'translateY(-2px)', boxShadow: '0 10px 24px rgba(15,34,51,0.08)' }
          : undefined,
      }}
    >
      <Box
        sx={{
          width: 52,
          height: 52,
          borderRadius: 3,
          display: 'grid',
          placeItems: 'center',
          color,
          bgcolor: `${color}1a`,
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary" noWrap>
          {label}
        </Typography>
        <Typography variant="h5" noWrap>
          {value}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        )}
      </Box>
    </Card>
  )
}
