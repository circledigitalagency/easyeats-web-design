// Vitest global test setup for the restaurant management portal.
// Registers jest-dom matchers (e.g. toBeInTheDocument) and cleans up the
// DOM between tests when using @testing-library/react.
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
  // Clear web storage between tests. Several components persist state to
  // localStorage (e.g. the Add Franchise wizard's in-progress draft, which
  // records the current step + form fields). Without clearing, one test's
  // persisted draft rehydrates into the next test's freshly mounted component,
  // restoring a later wizard step and leaking its controls (e.g. the Documents
  // step's bank <select>) into a test that expects an earlier step — causing
  // spurious "multiple elements with role combobox" failures. Clearing here
  // guarantees each test starts from clean storage.
  try {
    window.localStorage.clear()
    window.sessionStorage.clear()
  } catch {
    // Storage may be unavailable in some sandboxed environments; ignore.
  }
})
