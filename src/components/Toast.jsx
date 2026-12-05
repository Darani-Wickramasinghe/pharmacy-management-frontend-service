import { createContext, useCallback, useContext, useState } from 'react'

import { Alert, Snackbar } from '@mui/material'

const ToastContext = createContext({ notify: () => {} })

export function ToastProvider({ children }) {
  const [state, setState] = useState

({ open: false, message: '', severity: 'success' })

  const notify = useCallback(
    (message, severity = 'success') =>
      setState({ open: true, message, severity }),
    [],
  )

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <Snackbar
        open={state.open}
        autoHideDuration={4500}
        onClose={() => setState((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={state.severity}
          variant="filled"
          onClose={() => setState((s) => ({ ...s, open: false }))}
        >
          {state.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext)
}
