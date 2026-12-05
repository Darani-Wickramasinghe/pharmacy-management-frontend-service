import { createSlice, } from '@reduxjs/toolkit'

const STORAGE_KEY = 'pharmacy-auth'

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore corrupt storage
  }
  return { token: null, username: null, role: null }
}

const authSlice = createSlice({
  name: 'auth',
  initialState: load(),
  reducers: {
    loggedIn(state, action) {
      state.token = action.payload.token
      state.username = action.payload.username
      state.role = action.payload.role.toUpperCase()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    },
    loggedOut(state) {
      state.token = null
      state.username = null
      state.role = null
      localStorage.removeItem(STORAGE_KEY)
    },
  },
})

export const { loggedIn, loggedOut } = authSlice.actions
export default authSlice.reducer
