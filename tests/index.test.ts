import type * as Types from '@app/types.ts'
import * as Assert from '@std/assert'
import * as Fixtures from '@tests/fixtures/index.ts'

Fixtures.Stdin.setup()
const Kevent: Types.KeventApi = (await import('@neabyte/kevent')).default

function collect(seq: string): string[] {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch(seq)
  Fixtures.Stdin.dispatch(' ')
  Kevent.dispose()
  return got
}

Deno.test('Kevent - chord timing boundary at 500ms', () => {
  const realNow = performance.now.bind(performance)
  let mockTime = 1000
  performance.now = () => mockTime
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  mockTime = 1000
  Fixtures.Stdin.dispatch('\x1b[107;5u')
  mockTime = 1500
  Fixtures.Stdin.dispatch('\x1b[99;5u')
  Kevent.dispose()
  performance.now = realNow
  Assert.assertEquals(got, ['ctrl+k', 'ctrl+c', 'ctrl+k ctrl+c'])
})

Deno.test('Kevent - chord timing boundary at 501ms', () => {
  const realNow = performance.now.bind(performance)
  let mockTime = 1000
  performance.now = () => mockTime
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  mockTime = 1000
  Fixtures.Stdin.dispatch('\x1b[107;5u')
  mockTime = 1501
  Fixtures.Stdin.dispatch('\x1b[99;5u')
  Kevent.dispose()
  performance.now = realNow
  Assert.assertEquals(got, ['ctrl+k', 'ctrl+c'])
})

Deno.test('Kevent - deliver swallows callback errors', () => {
  const got: string[] = []
  Kevent.on(() => {
    throw new Error('callback failure')
  })
    .on((key) => got.push(key))
    .start()
  Fixtures.Stdin.dispatch('a')
  Kevent.dispose()
  Assert.assertEquals(got, ['a'])
})

Deno.test('Kevent - dispose clears callbacks', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Kevent.dispose()
  Fixtures.Stdin.dispatch('a')
  Assert.assertEquals(got, [])
})

Deno.test('Kevent - dispose returns instance for chaining', () => {
  Kevent.on(() => {})
  const result = Kevent.dispose()
  Assert.assertEquals(result, Kevent)
})

Deno.test('Kevent - dispose stops emission', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Kevent.dispose()
  Fixtures.Stdin.dispatch('a')
  Assert.assertEquals(got, [])
})

Deno.test('Kevent - dispose without start is safe', () => {
  Kevent.dispose()
  Kevent.dispose()
})

Deno.test('Kevent - emit forms chord cmd+k cmd+s on macos', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b[107;9u')
  Fixtures.Stdin.dispatch('\x1b[115;9u')
  Kevent.dispose()
  Assert.assertEquals(got, ['cmd+k', 'cmd+s', 'cmd+k cmd+s'])
})

Deno.test('Kevent - emit forms chord ctrl+k ctrl+c', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b[107;5u')
  Fixtures.Stdin.dispatch('\x1b[99;5u')
  Kevent.dispose()
  Assert.assertEquals(got, ['ctrl+k', 'ctrl+c', 'ctrl+k ctrl+c'])
})

Deno.test('Kevent - emit plain key clears pending chord', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b[107;5u')
  Fixtures.Stdin.dispatch('a')
  Fixtures.Stdin.dispatch('\x1b[99;5u')
  Kevent.dispose()
  Assert.assertEquals(got, ['ctrl+k', 'a', 'ctrl+c'])
})

Deno.test('Kevent - emit release never delivers', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b[97;5:3u')
  Kevent.dispose()
  Assert.assertEquals(got, [])
})

Deno.test('Kevent - emit repeat does not participate in chord', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b[107;5u')
  Fixtures.Stdin.dispatch('\x1b[107;5:2u')
  Fixtures.Stdin.dispatch('\x1b[99;5u')
  Kevent.dispose()
  Assert.assertEquals(got, ['ctrl+k', 'ctrl+k', 'ctrl+c', 'ctrl+k ctrl+c'])
})

Deno.test('Kevent - emit repeat produces single key without chord', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b[107;5u')
  Fixtures.Stdin.dispatch('\x1b[107;5:2u')
  Kevent.dispose()
  Assert.assertEquals(got, ['ctrl+k', 'ctrl+k'])
})

Deno.test('Kevent - emit shift-only does not form chord', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b[65;2u')
  Fixtures.Stdin.dispatch('\x1b[66;2u')
  Kevent.dispose()
  Assert.assertEquals(got, ['shift+a', 'shift+b'])
})

Deno.test('Kevent - escape sequence split across chunks', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b')
  Fixtures.Stdin.dispatch('[A')
  Kevent.dispose()
  Assert.assertEquals(got, ['up'])
})

Deno.test('Kevent - formatKey emits all modifiers in fixed order', () => {
  Assert.assertEquals(collect('\x1b[97;16u')[0], 'ctrl+shift+alt+cmd+a')
})

Deno.test('Kevent - formatKey emits alt modifier', () => {
  Assert.assertEquals(collect('\x1ba')[0], 'alt+a')
})

Deno.test('Kevent - formatKey emits ctrl modifier', () => {
  Assert.assertEquals(collect('\x01')[0], 'ctrl+a')
})

Deno.test('Kevent - formatKey emits meta modifier as cmd on macos', () => {
  Assert.assertEquals(collect('\x1b[107;9u')[0], 'cmd+k')
})

Deno.test('Kevent - formatKey emits plain key with no modifiers', () => {
  Assert.assertEquals(collect('a')[0], 'a')
})

Deno.test('Kevent - formatKey emits shift modifier', () => {
  Assert.assertEquals(collect('A')[0], 'shift+a')
})

Deno.test('Kevent - lone escape flushes via timer', async () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b')
  await new Promise((resolve) => setTimeout(resolve, 50))
  Kevent.dispose()
  Assert.assertEquals(got, ['escape'])
})

Deno.test('Kevent - mixed keys in one chunk', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b[Aa\x01\x1b[B')
  Kevent.dispose()
  Assert.assertEquals(got, ['up', 'a', 'ctrl+a', 'down'])
})

Deno.test('Kevent - multiple plain keys in one chunk', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('abc')
  Kevent.dispose()
  Assert.assertEquals(got, ['a', 'b', 'c'])
})

Deno.test('Kevent - on registers callback and receives keys', () => {
  const got = collect('a')
  Assert.assertEquals(got[0], 'a')
})

Deno.test('Kevent - on rejects non-function callback', () => {
  let thrown: unknown
  try {
    Kevent.on('not a function' as unknown as (key: string) => void)
  } catch (error) {
    thrown = error
  }
  Kevent.dispose()
  Assert.assertEquals(thrown instanceof TypeError, true)
})

Deno.test('Kevent - on rejects null callback', () => {
  let thrown: unknown
  try {
    Kevent.on(null as unknown as (key: string) => void)
  } catch (error) {
    thrown = error
  }
  Kevent.dispose()
  Assert.assertEquals(thrown instanceof TypeError, true)
})

Deno.test('Kevent - on rejects undefined callback', () => {
  let thrown: unknown
  try {
    Kevent.on(undefined as unknown as (key: string) => void)
  } catch (error) {
    thrown = error
  }
  Kevent.dispose()
  Assert.assertEquals(thrown instanceof TypeError, true)
})

Deno.test('Kevent - on returns instance for chaining', () => {
  const result = Kevent.on(() => {})
  Assert.assertEquals(result, Kevent)
  Kevent.dispose()
})

Deno.test('Kevent - on supports multiple callbacks', () => {
  const got1: string[] = []
  const got2: string[] = []
  Kevent.on((key) => got1.push(key))
    .on((key) => got2.push(key))
    .start()
  Fixtures.Stdin.dispatch('a')
  Kevent.dispose()
  Assert.assertEquals(got1, ['a'])
  Assert.assertEquals(got2, ['a'])
})

Deno.test('Kevent - spec alt+up', () => {
  Assert.assertEquals(collect('\x1b[1;3A')[0], 'alt+up')
})

Deno.test('Kevent - spec ctrl+alt+n', () => {
  Assert.assertEquals(collect('\x1b' + String.fromCharCode(14))[0], 'ctrl+alt+n')
})

Deno.test('Kevent - spec ctrl+comma', () => {
  Assert.assertEquals(collect('\x1b[44;5u')[0], 'ctrl+,')
})

Deno.test('Kevent - spec ctrl+shift+alt+f', () => {
  Assert.assertEquals(collect('\x1b[102;8u')[0], 'ctrl+shift+alt+f')
})

Deno.test('Kevent - spec ctrl+shift+p', () => {
  Assert.assertEquals(collect('\x1b[112;6u')[0], 'ctrl+shift+p')
})

Deno.test('Kevent - spec f5', () => {
  Assert.assertEquals(collect('\x1b[15~')[0], 'f5')
})

Deno.test('Kevent - spec shift+alt+down', () => {
  Assert.assertEquals(collect('\x1b[1;4B')[0], 'shift+alt+down')
})

Deno.test('Kevent - spec shift+escape', () => {
  Assert.assertEquals(collect('\x1b[27;2u')[0], 'shift+escape')
})

Deno.test('Kevent - start after dispose rebinds backend', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Kevent.dispose()
  got.length = 0
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('a')
  Kevent.dispose()
  Assert.assertEquals(got, ['a'])
})

Deno.test('Kevent - start binds backend and begins receiving keys', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Fixtures.Stdin.dispatch('\x1b[A')
  Kevent.dispose()
  Assert.assertEquals(got, ['up'])
})

Deno.test('Kevent - start is idempotent', () => {
  const got: string[] = []
  Kevent.on((key) => got.push(key)).start()
  Kevent.start()
  Fixtures.Stdin.dispatch('a')
  Kevent.start()
  Fixtures.Stdin.dispatch('b')
  Kevent.dispose()
  Assert.assertEquals(got, ['a', 'b'])
})
