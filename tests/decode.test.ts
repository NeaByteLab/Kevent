import type * as Types from '@app/types.ts'
import * as Assert from '@std/assert'
import * as Fixtures from '@tests/fixtures/index.ts'

Deno.test('Decode - buildParams decodes all modifiers combined', () => {
  const parsed: Types.KeventKey = Fixtures.Consume.consume('\x1b[97;16u').keys[0]!
  Assert.assertEquals(parsed.ctrlKey, true)
  Assert.assertEquals(parsed.shiftKey, true)
  Assert.assertEquals(parsed.altKey, true)
  Assert.assertEquals(parsed.metaKey, true)
})

Deno.test('Decode - buildParams decodes alt modifier', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[97;3u').keys[0]!.altKey, true)
})

Deno.test('Decode - buildParams decodes ctrl modifier', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[97;5u').keys[0]!.ctrlKey, true)
})

Deno.test('Decode - buildParams decodes meta modifier', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[97;9u').keys[0]!.metaKey, true)
})

Deno.test('Decode - buildParams decodes no modifiers', () => {
  const parsed = Fixtures.Consume.consume('\x1b[97;1u').keys[0]!
  Assert.assertEquals(parsed.ctrlKey, false)
  Assert.assertEquals(parsed.shiftKey, false)
  Assert.assertEquals(parsed.altKey, false)
  Assert.assertEquals(parsed.metaKey, false)
})

Deno.test('Decode - buildParams decodes press phase', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[97;5:1u').keys[0]!.eventType, 'press')
})

Deno.test('Decode - buildParams decodes release phase', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[97;5:3u').keys[0]!.eventType, 'release')
})

Deno.test('Decode - buildParams decodes repeat phase', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[97;5:2u').keys[0]!.eventType, 'repeat')
})

Deno.test('Decode - buildParams decodes shift modifier', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[97;2u').keys[0]!.shiftKey, true)
})

Deno.test('Decode - consume drains multiple plain chars from buffer', () => {
  const { keys } = Fixtures.Consume.consume('abc')
  Assert.assertEquals(
    keys.map((parsed) => parsed.keyName),
    ['a', 'b', 'c']
  )
})

Deno.test('Decode - consume empty buffer returns empty remaining', () => {
  const { keys, remaining } = Fixtures.Consume.consume('')
  Assert.assertEquals(keys.length, 0)
  Assert.assertEquals(remaining, '')
})

Deno.test('Decode - consume flushes incomplete escape when forced', () => {
  const { keys } = Fixtures.Consume.consume('\x1b', true)
  Assert.assertEquals(keys.length, 1)
  Assert.assertEquals(keys[0]!.keyName, 'escape')
})

Deno.test('Decode - consume handles mixed plain and escape sequences', () => {
  const { keys } = Fixtures.Consume.consume('a\x1b[A\x1b[15~b')
  Assert.assertEquals(
    keys.map((parsed) => parsed.keyName),
    ['a', 'up', 'f5', 'b']
  )
})

Deno.test('Decode - consume returns remaining on incomplete escape without force', () => {
  const { keys, remaining } = Fixtures.Consume.consume('\x1b')
  Assert.assertEquals(keys.length, 0)
  Assert.assertEquals(remaining, '\x1b')
})

Deno.test('Decode - decodeChar maps control codes to tab enter and backspace', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\t').keys[0]!.keyName, 'tab')
  Assert.assertEquals(Fixtures.Consume.consume('\r').keys[0]!.keyName, 'enter')
  Assert.assertEquals(Fixtures.Consume.consume('\x7f').keys[0]!.keyName, 'backspace')
})

Deno.test('Decode - decodeChar maps ctrl letter codes with ctrl flag', () => {
  const a = Fixtures.Consume.consume('\x01').keys[0]!
  Assert.assertEquals(a.keyName, 'a')
  Assert.assertEquals(a.ctrlKey, true)
  const k = Fixtures.Consume.consume('\x0b').keys[0]!
  Assert.assertEquals(k.keyName, 'k')
  Assert.assertEquals(k.ctrlKey, true)
  const z = Fixtures.Consume.consume('\x1a').keys[0]!
  Assert.assertEquals(z.keyName, 'z')
  Assert.assertEquals(z.ctrlKey, true)
})

Deno.test('Decode - decodeChar maps digits and punctuation', () => {
  Assert.assertEquals(Fixtures.Consume.consume('0').keys[0]!.keyName, '0')
  Assert.assertEquals(Fixtures.Consume.consume('9').keys[0]!.keyName, '9')
  Assert.assertEquals(Fixtures.Consume.consume(',').keys[0]!.keyName, ',')
  Assert.assertEquals(Fixtures.Consume.consume('.').keys[0]!.keyName, '.')
})

Deno.test('Decode - decodeChar maps escape code to escape key', () => {
  const { keys } = Fixtures.Consume.consume('\x1b', true)
  Assert.assertEquals(keys[0]!.keyName, 'escape')
})

Deno.test('Decode - decodeChar maps lowercase letters', () => {
  Assert.assertEquals(Fixtures.Consume.consume('a').keys[0]!.keyName, 'a')
  Assert.assertEquals(Fixtures.Consume.consume('z').keys[0]!.keyName, 'z')
})

Deno.test('Decode - decodeChar maps nul to ctrl+space', () => {
  const parsed = Fixtures.Consume.consume('\x00').keys[0]!
  Assert.assertEquals(parsed.keyName, 'space')
  Assert.assertEquals(parsed.ctrlKey, true)
})

Deno.test('Decode - decodeChar maps space code without ctrl flag', () => {
  const parsed = Fixtures.Consume.consume(' ').keys[0]!
  Assert.assertEquals(parsed.keyName, 'space')
  Assert.assertEquals(parsed.ctrlKey, false)
})

Deno.test('Decode - decodeChar maps uppercase letters with shift', () => {
  const parsed = Fixtures.Consume.consume('A').keys[0]!
  Assert.assertEquals(parsed.keyName, 'a')
  Assert.assertEquals(parsed.shiftKey, true)
})

Deno.test('Decode - matchEscape resolves alt sequences', () => {
  const parsed = Fixtures.Consume.consume('\x1ba').keys[0]!
  Assert.assertEquals(parsed.keyName, 'a')
  Assert.assertEquals(parsed.altKey, true)
})

Deno.test('Decode - matchEscape resolves csi boundaries', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[A').keys[0]!.keyName, 'up')
})

Deno.test('Decode - matchEscape resolves double escape', () => {
  const { keys } = Fixtures.Consume.consume('\x1b\x1b', true)
  Assert.assertEquals(
    keys.map((parsed) => parsed.keyName),
    ['escape', 'escape']
  )
})

Deno.test('Decode - matchEscape resolves ss3 boundaries', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1bOP').keys[0]!.keyName, 'f1')
})

Deno.test('Decode - matchEscape returns pending on incomplete csi', () => {
  const { keys, remaining } = Fixtures.Consume.consume('\x1b[')
  Assert.assertEquals(keys.length, 0)
  Assert.assertEquals(remaining, '\x1b[')
})

Deno.test('Decode - matchEscape returns pending on incomplete ss3', () => {
  const { keys, remaining } = Fixtures.Consume.consume('\x1bO')
  Assert.assertEquals(keys.length, 0)
  Assert.assertEquals(remaining, '\x1bO')
})

Deno.test('Decode - rules decode bare csi sequences', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[A').keys[0]!.keyName, 'up')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[B').keys[0]!.keyName, 'down')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[H').keys[0]!.keyName, 'home')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[F').keys[0]!.keyName, 'end')
})

Deno.test('Decode - rules decode bare csi shift+tab', () => {
  const parsed = Fixtures.Consume.consume('\x1b[Z').keys[0]!
  Assert.assertEquals(parsed.keyName, 'tab')
  Assert.assertEquals(parsed.shiftKey, true)
})

Deno.test('Decode - rules decode kitty protocol basic key', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[97u').keys[0]!.keyName, 'a')
})

Deno.test('Decode - rules decode kitty protocol repeat and release phases', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[97;5:2u').keys[0]!.eventType, 'repeat')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[97;5:3u').keys[0]!.eventType, 'release')
})

Deno.test('Decode - rules decode kitty protocol special keys', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[57376u').keys[0]!.keyName, 'f13')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[57398u').keys[0]!.keyName, 'f35')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[57399u').keys[0]!.keyName, 'numpad0')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[57428u').keys[0]!.keyName, 'mediaplay')
})

Deno.test('Decode - rules decode kitty protocol with modifiers', () => {
  const parsed = Fixtures.Consume.consume('\x1b[97;5u').keys[0]!
  Assert.assertEquals(parsed.keyName, 'a')
  Assert.assertEquals(parsed.ctrlKey, true)
})

Deno.test('Decode - rules decode modified csi sequences', () => {
  const up = Fixtures.Consume.consume('\x1b[1;5A').keys[0]!
  Assert.assertEquals(up.keyName, 'up')
  Assert.assertEquals(up.ctrlKey, true)
  const altup = Fixtures.Consume.consume('\x1b[1;3A').keys[0]!
  Assert.assertEquals(altup.altKey, true)
  const shiftup = Fixtures.Consume.consume('\x1b[1;2A').keys[0]!
  Assert.assertEquals(shiftup.shiftKey, true)
})

Deno.test('Decode - rules decode ss3 function sequences', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1bOP').keys[0]!.keyName, 'f1')
  Assert.assertEquals(Fixtures.Consume.consume('\x1bOQ').keys[0]!.keyName, 'f2')
  Assert.assertEquals(Fixtures.Consume.consume('\x1bOR').keys[0]!.keyName, 'f3')
  Assert.assertEquals(Fixtures.Consume.consume('\x1bOS').keys[0]!.keyName, 'f4')
})

Deno.test('Decode - rules decode tilde sequences', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[15~').keys[0]!.keyName, 'f5')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[11~').keys[0]!.keyName, 'f1')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[24~').keys[0]!.keyName, 'f12')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[3~').keys[0]!.keyName, 'delete')
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[2~').keys[0]!.keyName, 'insert')
})

Deno.test('Decode - rules decode tilde sequences with modifiers', () => {
  Assert.assertEquals(Fixtures.Consume.consume('\x1b[15;5~').keys[0]!.ctrlKey, true)
})
