import { Box, Paper, Typography } from '@mui/material'
import BrandLogo from '../../components/BrandLogo'

// Split-screen layout used by the login, forgot and reset password pages.
export default function AuthShell({
                                      title,
                                      subtitle,
                                      children,
                                  }

) {
    return (
        <Box sx={{ minHeight: '100vh', display: 'flex' }}>
            {/* Left brand panel */}
            <Box
                sx={{
                    display: { xs: 'none', md: 'flex' },
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    width: '53.5%',
                    px: 6,
                    py: 6,
                    color: '#fff',
                    background:
                        'radial-gradient(circle at 18% 10%, rgba(30,148,214,0.95) 0%, rgba(30,148,214,0) 45%), linear-gradient(180deg, #1177b5 0%, #0b4f80 55%, #07375c 100%)',
                }}
            >
                <Typography
                    component="h1"
                    sx={{
                        fontWeight: 800,
                        fontSize: { md: 32, lg: 40 },
                        letterSpacing: '-0.02em',
                        lineHeight: 1.15,
                        color: '#fff',
                    }}
                >
                    Pharmacy Management System
                </Typography>
                <Typography
                    sx={{
                        mt: 2,
                        mb: 6,
                        fontSize: { md: 16, lg: 19 },
                        color: 'rgba(255,255,255,0.88)',
                    }}
                >
                    Stock, sales and suppliers in one place.
                </Typography>
                <Box
                    component="img"
                    src="/login-illustration.png"
                    alt="Pharmacists serving customers at a pharmacy counter"
                    sx={{
                        width: '100%',
                        maxWidth: 650,
                        height: 'auto',
                        display: 'block',
                        borderRadius: '28px',
                        boxShadow: '0 30px 60px rgba(0,0,0,0.35)',
                    }}
                />
            </Box>

            <Box
                sx={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    p: 2,
                    bgcolor: 'background.default',
                }}
            >
                <Paper
                    sx={{
                        p: { xs: 3, sm: 5 },
                        width: '100%',
                        maxWidth: 440,
                        boxShadow: '0 20px 50px rgba(15,34,51,0.08)',
                        border: '1px solid',
                        borderColor: 'divider',
                    }}
                >
                    <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 3 }}>
                        <BrandLogo />
                    </Box>
                    <Typography variant="h5">{title}</Typography>
                    {subtitle && (
                        <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
                            {subtitle}
                        </Typography>
                    )}
                    {!subtitle && <Box sx={{ mb: 3 }} />}
                    {children}
                </Paper>
            </Box>
        </Box>
    )
}
