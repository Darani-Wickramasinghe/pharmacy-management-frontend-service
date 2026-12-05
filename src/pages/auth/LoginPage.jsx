import { useState } from 'react'

import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom'
import { Alert, Box, Button, Link, TextField } from '@mui/material'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { loggedIn } from '../../features/auth/authSlice'
import { useLoginMutation } from '../../services/api'
import { errorMessage } from '../../utils/format'
import { homeFor } from '../../utils/nav'
import AuthShell from './AuthShell'

export default function LoginPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { token, role } = useAppSelector((s) => s.auth)
  const [login, { isLoading, error }] = useLoginMutation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  if (token && role) return <Navigate to={homeFor(role)} replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const result = await login({ username, password }).unwrap()
      dispatch(loggedIn(result))
      navigate(homeFor(result.role.toUpperCase()), {
        replace: true,
      })
    } catch {
      // the error is shown below
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your account to continue">
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 2 }}>
        {error && <Alert severity="error">{errorMessage(error)}</Alert>}
        <TextField
          label="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoFocus
          required
        />
        <TextField
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" variant="contained" size="large" disabled={isLoading}>
          {isLoading ? 'Signing in...' : 'Sign in'}
        </Button>
        <Link component={RouterLink} to="/forgot-password" sx={{ textAlign: 'center', display: 'block' }}>
          Forgot your password?
        </Link>
      </Box>
    </AuthShell>
  )
}
