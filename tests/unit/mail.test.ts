import { describe, expect, it } from 'vitest'
import { linkEmail } from '../../server/services/mail'

describe('linkEmail', () => {
  it('escapes HTML in every interpolated value and keeps the idempotency key', () => {
    const m = linkEmail('a@example.test', 'S', '<b>hi</b> & "x"', 'Go<', 'https://app.test/r?token=a"b&c', 'key-1')
    expect(m.idempotencyKey).toBe('key-1')
    expect(m.html).not.toContain('<b>')
    expect(m.html).toContain('&#60;b&#62;hi&#60;/b&#62; &#38; &#34;x&#34;')
    expect(m.html).toContain('href="https://app.test/r?token=a&#34;b&#38;c"')
    expect(m.html).toContain('Go&#60;')
    expect(m.text).toContain('Go<: https://app.test/r?token=a"b&c')
  })
})
