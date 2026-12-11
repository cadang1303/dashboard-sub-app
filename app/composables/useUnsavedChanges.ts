/** Warns before closing the tab or navigating away when a form has unsaved edits. */
export function useUnsavedChanges(isDirty: () => boolean, isSubmitting: () => boolean) {
  function onBeforeUnload(event: BeforeUnloadEvent) {
    if (!isDirty() || isSubmitting()) return
    event.preventDefault()
  }

  onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
  onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))

  onBeforeRouteLeave(() => {
    if (!isDirty() || isSubmitting()) return true
    return window.confirm('Bạn có thay đổi chưa lưu. Bạn có chắc muốn rời khỏi trang này?')
  })
}

