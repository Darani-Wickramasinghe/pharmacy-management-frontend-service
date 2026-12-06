import { useState } from 'react'

import { Link as RouterLink } from 'react-router-dom'
import { Alert, Box, Button, Link, TextField } from '@mui/material'
import { useForgotPasswordMutation } from '../../services/api'
import { errorMessage } from '../../utils/format'
import AuthShell from './AuthShell'

export default function ForgotPasswordPage() {
  const [forgotPassword, { isLoading, error, data }] =
    useForgotPasswordMutation()
  const [email, setEmail] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await forgotPassword({ email }).unwrap()
    } catch {
      // shown below
    }
  }

  return (
    <AuthShell
      title="Forgot password"
      subtitle="We will email you a reset link"
    >
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 2 }}>
        {error && <Alert severity="error">{errorMessage(error)}</Alert>}
        {data && <Alert severity="success">{data.message}</Alert>}
        <TextField
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoFocus
        />
        <Button type="submit" variant="contained" size="large" disabled={isLoading}>
          {isLoading ? 'Sending...' : 'Send reset link'}
        </Button>
        <Link component={RouterLink} to="/login" sx={{ textAlign: 'center', display: 'block' }}>
          Back to sign in
        </Link>
      </Box>
    </AuthShell>
  )
}
