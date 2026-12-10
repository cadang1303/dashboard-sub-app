declare module '#auth-utils' {
  interface User {
    id: string
    email: string
  }
  /** Server-only; compared with users.session_version on every authenticated request. */
  interface SecureSessionData {
    sessionVersion: number
  }
}

export {}
