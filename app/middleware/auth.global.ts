const guestOnly = new Set(['/login', '/register'])
// Email links can be opened signed in or out.
const publicPaths = new Set(['/verify-email', '/forgot-password', '/reset-password'])

export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn } = useUserSession()
  if (publicPaths.has(to.path)) return
  if (guestOnly.has(to.path)) {
    if (loggedIn.value) return navigateTo('/')
    return
  }
  // Client navigations trust the session loaded at page load; a session that expires mid-visit is caught by the first API 401 (useApi reloads to /login).
  if (!loggedIn.value) return navigateTo('/login')
})
