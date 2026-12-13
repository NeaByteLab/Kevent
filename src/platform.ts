import type * as Types from '@app/types.ts'

/**
 * Host platform detection module.
 * @description Identifies browser, node, and operating system.
 */
export default (() => {
  /** Global environment with navigator and process */
  const environment = globalThis as unknown as Types.KeventHost
  /** Whether running inside a browser */
  const browser = environment.navigator !== undefined && environment.window !== undefined
  /** Platform string from navigator or process */
  const platform = environment.navigator?.platform ?? environment.process?.platform ?? ''
  /** Whether running on macos */
  const macos = /mac|darwin|iphone|ipad|ipod/i.test(platform)
  /** Whether running on windows */
  const windows = /win/i.test(platform)

  return {
    browser,
    node: environment.process !== undefined && !browser,
    macos,
    windows,
    linux: /linux|freebsd|openbsd|sunos/i.test(platform),
    metaLabel: macos ? 'cmd' : windows ? 'win' : 'meta'
  } as Types.KeventPlatform
})()
