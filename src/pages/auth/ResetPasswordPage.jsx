import { useState } from 'react'

import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Link, TextField } from '@mui/material'
import { useResetPasswordMutation } from '../../services/api'
import { errorMessage } from '../../utils/format'
import AuthShell from './AuthShell'

const MIN_LENGTH = 8

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [resetPassword, { isLoading, error, isSuccess }] =
    useResetPasswordMutation()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [localError, setLocalError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError(null)

    if (password.length < MIN_LENGTH) {
      setLocalError(`Password must be at least ${MIN_LENGTH} characters`)
      return
    }
    if (password !== confirm) {
      setLocalError('Passwords do not match')
      return
    }

    try {
      await resetPassword({ token, newPassword: password }).unwrap()
    } catch {
      // shown below
    }
  }

  if (!token) {
    return (
      <AuthShell title="Reset password">
        <Alert severity="error">
          This reset link is missing its token. Please request a new link.
        </Alert>
        <Link component={RouterLink} to="/forgot-password">
          Request a new link
        </Link>
      </AuthShell>
    )
  }

  if (isSuccess) {
    return (
      <AuthShell title="Password updated">
        <Alert severity="success" sx={{ mb: 2 }}>
          Your password was changed. You can sign in now.
        </Alert>
        <Button component={RouterLink} to="/login" variant="contained" fullWidth>
          Go to sign in
        </Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Choose a new password">
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 2 }}>
        {(localError || error) && (
          <Alert severity="error">{localError ?? errorMessage(error)}</Alert>
        )}
        <TextField
          label="New password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoFocus
          helperText={`At least ${MIN_LENGTH} characters`}
        />
        <TextField
          label="Confirm password"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
        <Button type="submit" variant="contained" size="large" disabled={isLoading}>
          {isLoading ? 'Saving...' : 'Reset password'}
        </Button>
      </Box>
    </AuthShell>
  )
}
