import * as Assert from '@std/assert'
import Platform from '@app/platform.ts'

Deno.test('Platform - browser returns false in deno runtime', () => {
  Assert.assertEquals(Platform.browser, false)
})

Deno.test('Platform - linux returns false on darwin platform', () => {
  Assert.assertEquals(Platform.linux, false)
})

Deno.test('Platform - macos returns true on darwin platform', () => {
  Assert.assertEquals(Platform.macos, true)
})

Deno.test('Platform - metaLabel returns cmd on macos', () => {
  Assert.assertEquals(Platform.metaLabel, 'cmd')
})

Deno.test('Platform - node returns true in deno runtime', () => {
  Assert.assertEquals(Platform.node, true)
})

Deno.test('Platform - windows returns false on darwin platform', () => {
  Assert.assertEquals(Platform.windows, false)
})
