import type * as Types from '@app/types.ts'
import * as Assert from '@std/assert'
import * as Fixtures from '@tests/fixtures/index.ts'

Fixtures.Browser.setup()
const { default: Backend } = await import('@app/backend.ts')

Deno.test('Backend - attach binds keydown listener on browser target', () => {
  const dispose = Backend.attach(() => {})
  Assert.assertEquals(typeof Fixtures.Browser.listener, 'function')
  dispose()
})

Deno.test('Backend - attach delivers parsed events to handler', () => {
  const received: Types.KeventKey[] = []
  const dispose = Backend.attach((parsed) => received.push(parsed))
  Fixtures.Browser.press('a')
  dispose()
  Assert.assertEquals(received.length, 1)
  Assert.assertEquals(received[0]!.keyName, 'a')
})

Deno.test('Backend - attach disposer prevents further delivery', () => {
  const received: Types.KeventKey[] = []
  const dispose = Backend.attach((parsed) => received.push(parsed))
  dispose()
  Fixtures.Browser.press('a')
  Assert.assertEquals(received.length, 0)
})

Deno.test('Backend - attach disposer removes keydown listener', () => {
  const dispose = Backend.attach(() => {})
  dispose()
  Assert.assertEquals(Fixtures.Browser.listener, undefined)
})

Deno.test('Backend - attach handles multiple bind and dispose cycles', () => {
  const received: Types.KeventKey[] = []
  for (let index = 0; index < 3; index++) {
    const dispose = Backend.attach((parsed) => received.push(parsed))
    Fixtures.Browser.press('a')
    dispose()
  }
  Assert.assertEquals(received.length, 3)
})

Deno.test('Backend - attach ignores events with unsupported keys', () => {
  const received: Types.KeventKey[] = []
  const dispose = Backend.attach((parsed) => received.push(parsed))
  Fixtures.Browser.press('F25')
  Fixtures.Browser.press('')
  Fixtures.Browser.press('Foo')
  dispose()
  Assert.assertEquals(received.length, 0)
})

Deno.test('Backend - attach passes correct modifier flags to handler', () => {
  const received: Types.KeventKey[] = []
  const dispose = Backend.attach((parsed) => received.push(parsed))
  Fixtures.Browser.press('k', { ctrlKey: true })
  dispose()
  Assert.assertEquals(received[0]!.ctrlKey, true)
  Assert.assertEquals(received[0]!.keyName, 'k')
})

Deno.test('Backend - attach returns noop when addEventListener missing', () => {
  const target = globalThis as { addEventListener: unknown }
  const saved = target.addEventListener
  target.addEventListener = null
  const dispose = Backend.attach(() => {})
  dispose()
  target.addEventListener = saved
})
