import type * as Types from '@app/types.ts'

/**
 * Node stdin mock fixture.
 * @description Mocks process stdin for terminal input testing.
 */
export default (() => {
  const listeners: Array<(data: string) => void> = []
  const stdin: Types.KeventStdin = {
    isTTY: true,
    isRaw: false,
    setRawMode(enable: boolean) {
      this.isRaw = enable
    },
    resume() {},
    pause() {},
    setEncoding() {},
    on(_event: string, listener: (data: string) => void) {
      listeners.push(listener)
    },
    off(_event: string, listener: (data: string) => void) {
      const index = listeners.indexOf(listener)
      if (index !== -1) {
        listeners.splice(index, 1)
      }
    }
  }

  /** Set up process stdin mock */
  function setup(): void {
    ;(globalThis as unknown as { process: { stdin: Types.KeventStdin } }).process = {
      stdin
    }
  }

  /**
   * Dispatch chunk to all stdin listeners.
   * @description Sends a data chunk to registered data listeners.
   * @param chunk - Raw string data to send to stdin
   * @example
   * ```ts
   * dispatch('\x1b[A')
   * // returns undefined, void function
   * ```
   */
  function dispatch(chunk: string): void {
    for (const listener of listeners) {
      listener(chunk)
    }
  }

  return { dispatch, setup }
})()
