export default defineNuxtRouteMiddleware(async () => {
  const { user, fetchSession } = useBlueskyAuth()

  if (!user.value) {
    await fetchSession()
  }

  if (!user.value) {
    return navigateTo('/login')
  }
})