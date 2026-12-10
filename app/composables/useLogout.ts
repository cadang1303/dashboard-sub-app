export function useLogout() {
  const { clear } = useUserSession()
  return async () => {
    await clear()
    // Hard reload drops every client-held copy of private data, not just session state.
    reloadNuxtApp({ path: '/login' })
  }
}
