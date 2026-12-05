import { Box, Typography } from '@mui/material'
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacyRounded'
import { APP_NAME } from '../config'

export default function BrandLogo({
  light,
  size = 40,
}

) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
      <Box
        sx={{
          width: size,
          height: size,
          borderRadius: 3,
          display: 'grid',
          placeItems: 'center',
          color: '#fff',
          background: light
            ? 'rgba(255,255,255,0.18)'
            : 'linear-gradient(135deg, #0b6fb8 0%, #0ea5a4 100%)',
          boxShadow: light ? 'none' : '0 6px 16px rgba(11,111,184,0.35)',
        }}
      >
        <LocalPharmacyIcon />
      </Box>
      <Typography
        sx={{
          fontWeight: 800,
          letterSpacing: '-0.02em',
          fontSize: 18,
          color: light ? '#fff' : 'text.primary',
          lineHeight: 1.1,
        }}
      >
        {APP_NAME}
      </Typography>
    </Box>
  )
}
