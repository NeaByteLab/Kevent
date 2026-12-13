import type * as Types from '@app/types.ts'
import Decode from '@app/decode.ts'

/**
 * Decode consume helper fixture.
 * @description Wraps Decode consume for test assertions.
 */
export default (() => {
  /**
   * Consume buffer and collect parsed keys.
   * @description Drains buffer through Decode collecting results.
   * @param buffer - Raw input buffer to consume
   * @param force - Flush incomplete escape sequences as escape
   * @returns Parsed keys and remaining buffer string
   * @example
   * ```ts
   * consume('\x1b[A')
   * // returns keys and remaining buffer
   * ```
   */
  function consume(buffer: string, force = false): { keys: Types.KeventKey[]; remaining: string } {
    const collected: Types.KeventKey[] = []
    return {
      keys: collected,
      remaining: Decode.consume(buffer, (parsed) => collected.push(parsed), force)
    }
  }

  return { consume }
})()
