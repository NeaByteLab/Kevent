import type * as Types from '@app/types.ts'
import * as Assert from '@std/assert'
import * as Fixtures from '@tests/fixtures/index.ts'
import Browser from '@app/browser.ts'

Deno.test('Browser - browserKey copies meta flag from event', () => {
  const parsed: Types.KeventKey | undefined = Browser.browserKey(
    Fixtures.Event.event('k', { metaKey: true })
  )
  Assert.assertEquals(parsed?.metaKey, true)
})

Deno.test('Browser - browserKey copies modifier flags from event', () => {
  const parsed = Browser.browserKey(Fixtures.Event.event('a', { ctrlKey: true, altKey: true }))
  Assert.assertEquals(parsed?.ctrlKey, true)
  Assert.assertEquals(parsed?.altKey, true)
  Assert.assertEquals(parsed?.shiftKey, false)
  Assert.assertEquals(parsed?.metaKey, false)
})

Deno.test('Browser - browserKey maps arrow keys to direction names', () => {
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('ArrowUp'))?.keyName, 'up')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('ArrowDown'))?.keyName, 'down')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('ArrowLeft'))?.keyName, 'left')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('ArrowRight'))?.keyName, 'right')
})

Deno.test('Browser - browserKey maps function keys f1 through f20', () => {
  for (let index = 1; index <= 20; index++) {
    Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('F' + index))?.keyName, 'f' + index)
  }
})

Deno.test('Browser - browserKey maps named keys from browserMap', () => {
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('Enter'))?.keyName, 'enter')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('Escape'))?.keyName, 'escape')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('Backspace'))?.keyName, 'backspace')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('Tab'))?.keyName, 'tab')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('Delete'))?.keyName, 'delete')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('Insert'))?.keyName, 'insert')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('Home'))?.keyName, 'home')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('End'))?.keyName, 'end')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('PageUp'))?.keyName, 'pageup')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('PageDown'))?.keyName, 'pagedown')
})

Deno.test('Browser - browserKey maps single lowercase chars directly', () => {
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('a'))?.keyName, 'a')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('z'))?.keyName, 'z')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('0'))?.keyName, '0')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('9'))?.keyName, '9')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event(','))?.keyName, ',')
})

Deno.test('Browser - browserKey maps space to space key name', () => {
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event(' '))?.keyName, 'space')
})

Deno.test('Browser - browserKey maps special named keys', () => {
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('ContextMenu'))?.keyName, 'menu')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('CapsLock'))?.keyName, 'capslock')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('ScrollLock'))?.keyName, 'scrolllock')
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('NumLock'))?.keyName, 'numlock')
  Assert.assertEquals(
    Browser.browserKey(Fixtures.Event.event('PrintScreen'))?.keyName,
    'printscreen'
  )
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('Pause'))?.keyName, 'pause')
})

Deno.test('Browser - browserKey maps uppercase chars with shift flag', () => {
  const parsed = Browser.browserKey(Fixtures.Event.event('A', { shiftKey: true }))
  Assert.assertEquals(parsed?.keyName, 'a')
  Assert.assertEquals(parsed?.shiftKey, true)
})

Deno.test('Browser - browserKey rejects empty key string', () => {
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('')), undefined)
})

Deno.test('Browser - browserKey rejects function keys above f20', () => {
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('F25')), undefined)
})

Deno.test('Browser - browserKey rejects unsupported multi-char keys', () => {
  Assert.assertEquals(Browser.browserKey(Fixtures.Event.event('Foo')), undefined)
})

Deno.test('Browser - browserKey sets press phase when event does not repeat', () => {
  const parsed = Browser.browserKey(Fixtures.Event.event('a'))
  Assert.assertEquals(parsed?.eventType, 'press')
})

Deno.test('Browser - browserKey sets repeat phase when event repeats', () => {
  const parsed = Browser.browserKey(Fixtures.Event.event('a', { repeat: true }))
  Assert.assertEquals(parsed?.eventType, 'repeat')
})
