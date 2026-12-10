import { describe, expect, it } from 'vitest'
import { tokenTtlMinutes } from '#shared/constants'
import { linkEmail } from '../../server/services/mail'

describe('linkEmail', () => {
  it('escapes HTML in every interpolated value and keeps the idempotency key', () => {
    const m = linkEmail('a@example.test', { subject: 'S', intro: '<b>hi</b> & "x"', action: 'Go<', url: 'https://app.test/r?token=a"b&c', idempotencyKey: 'key-1' })
    expect(m.idempotencyKey).toBe('key-1')
    expect(m.html).not.toContain('<b>')
    expect(m.html).toContain('&#60;b&#62;hi&#60;/b&#62; &#38; &#34;x&#34;')
    expect(m.html).toContain('href="https://app.test/r?token=a&#34;b&#38;c"')
    expect(m.html).toContain('Go&#60;')
    expect(m.text).toContain('Go<: https://app.test/r?token=a"b&c')
  })

  it('adds the token note by default and lets a caller replace it', () => {
    const base = { subject: 'S', intro: 'I', action: 'A', url: 'https://app.test', idempotencyKey: 'k' }
    const plain = linkEmail('a@example.test', base)
    expect(plain.text).toContain(`${tokenTtlMinutes} phút`)
    expect(plain.html).toContain(`${tokenTtlMinutes} phút`)
    const custom = linkEmail('a@example.test', { ...base, note: 'Ghi chú <riêng>' })
    expect(custom.text).toContain('Ghi chú <riêng>')
    expect(custom.html).toContain('Ghi chú &#60;riêng&#62;')
    expect(custom.text).not.toContain('phút')
  })
})
