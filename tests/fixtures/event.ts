import type * as Types from '@app/types.ts'

/**
 * Browser key event factory fixture.
 * @description Constructs browser key event objects for testing.
 */
export default (() => {
  /**
   * Create a browser keyboard event.
   * @description Builds a KeventBrowserKey with modifier overrides.
   * @param keyValue - Browser key value like Enter or a
   * @param flags - Partial modifier flags to override
   * @returns Constructed browser keyboard event
   * @example
   * ```ts
   * event('a', { ctrlKey: true })
   * // returns browser keyboard event
   * ```
   */
  function event(
    keyValue: string,
    flags: Partial<Types.KeventBrowserKey> = {}
  ): Types.KeventBrowserKey {
    return {
      key: keyValue,
      ctrlKey: flags.ctrlKey ?? false,
      altKey: flags.altKey ?? false,
      shiftKey: flags.shiftKey ?? false,
      metaKey: flags.metaKey ?? false,
      repeat: flags.repeat ?? false
    }
  }

  return { event }
})()
