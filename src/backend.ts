import type * as Types from '@app/types.ts'
import Browser from '@app/browser.ts'
import Decode from '@app/decode.ts'
import Platform from '@app/platform.ts'

/**
 * Input backend binder.
 * @description Wires browser or node input to handler.
 */
export default (() => {
  /**
   * Attempt an action ignoring errors.
   * @description Runs the action and swallows thrown exceptions.
   * @param action - Function to execute safely
   * @example
   * ```ts
   * attempt(() => stdin.pause())
   * // returns undefined, void function
   * ```
   */
  function attempt(action: () => void): void {
    try {
      action()
    } catch {
      void 0
    }
  }

  return {
    /**
     * Bind the backend to a handler.
     * @description Wires browser or node input to the handler.
     * @param handler - Receiver of each parsed key event
     * @returns Disposer that tears down the backend binding
     * @example
     * ```ts
     * const detach = attach(emit)
     * detach()
     * // returns disposer function
     * ```
     */
    attach(handler: (parsed: Types.KeventKey) => void): () => void {
      if (Platform.browser) {
        const target = globalThis as unknown as Types.KeventBrowserTarget
        if (
          typeof target.addEventListener !== 'function' ||
          typeof target.removeEventListener !== 'function'
        ) {
          return () => {}
        }
        const listener = (event: Types.KeventBrowserKey) => {
          const parsed = Browser.browserKey(event)
          if (parsed) {
            handler(parsed)
          }
        }
        target.addEventListener('keydown', listener, true)
        return () => target.removeEventListener('keydown', listener, true)
      }
      const stdin = (globalThis as unknown as Types.KeventHost).process?.stdin
      if (!stdin || typeof stdin.setRawMode !== 'function') {
        return () => {}
      }
      const wasRaw = stdin.isRaw
      attempt(() => stdin.setRawMode(true))
      stdin.resume()
      stdin.setEncoding('utf8')
      let buffer = ''
      let timer: ReturnType<typeof setTimeout> | undefined
      function schedule() {
        if (timer !== undefined) {
          clearTimeout(timer)
          timer = undefined
        }
        if (buffer.length > 0) {
          timer = setTimeout(() => {
            timer = undefined
            buffer = Decode.consume(buffer, handler, true)
            schedule()
          }, 30)
        }
      }
      const onData = (chunk: string) => {
        buffer += chunk
        buffer = Decode.consume(buffer, handler, false)
        schedule()
      }
      stdin.on('data', onData)
      return () => {
        if (timer !== undefined) {
          clearTimeout(timer)
          timer = undefined
        }
        buffer = ''
        attempt(() => stdin.off('data', onData))
        attempt(() => stdin.setRawMode(wasRaw))
        attempt(() => stdin.pause())
      }
    }
  }
})()
