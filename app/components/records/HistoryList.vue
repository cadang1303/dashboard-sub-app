<script setup lang="ts">
import type { AuditEventDto } from '#shared/types/domain'

const props = defineProps<{
  events: AuditEventDto[]
  /** Field key → label; only these fields are diffed. */
  fieldLabels: Record<string, string>
  timeZone: string
}>()

const actionLabels: Record<AuditEventDto['action'], string> = {
  CREATE: 'Tạo mới',
  UPDATE: 'Chỉnh sửa',
  RENEW: 'Gia hạn',
  DELETE: 'Xóa',
  RESTORE: 'Khôi phục',
}

function changes(event: AuditEventDto) {
  const { before, after } = event
  if (!before || !after) return []
  return Object.keys(props.fieldLabels)
    .filter(key => before[key] !== after[key])
    .map(key => `${props.fieldLabels[key]}: ${before[key] ?? '—'} → ${after[key] ?? '—'}`)
}
</script>

<template>
  <section class="history" aria-labelledby="history-title">
    <h2 id="history-title">Lịch sử thay đổi</h2>
    <ol v-if="events.length" class="history-list">
      <li v-for="event in events" :key="event.id">
        <strong>{{ actionLabels[event.action] ?? event.action }}</strong>
        <span class="history-meta">
          bởi {{ event.actorIsOwner ? 'bạn' : 'người khác' }} ·
          <time :datetime="event.occurredAt">{{ formatInstant(event.occurredAt, timeZone) }}</time>
        </span>
        <ul v-if="changes(event).length">
          <li v-for="line in changes(event)" :key="line">{{ line }}</li>
        </ul>
      </li>
    </ol>
    <p v-else class="subhead">Chưa có lịch sử.</p>
  </section>
</template>
