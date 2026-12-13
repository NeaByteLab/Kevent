import type * as Types from '@app/types.ts'

import Event from '@tests/fixtures/event.ts'

/**
 * Browser test environment fixture.
 * @description Mocks browser globals and provides press helper.
 */
export default (() => {
  const fixture: {
    /** Current captured listener or undefined */
    listener: ((event: Types.KeventBrowserKey) => void) | undefined
    /** Set up browser environment globals */
    setup: () => void
    /** Simulate a browser key press */
    press: (keyValue: string, flags?: Partial<Types.KeventBrowserKey>) => void
  } = {
    listener: undefined,
    setup() {
      const target = globalThis as unknown as {
        window?: unknown
        addEventListener?: Types.KeventBrowserTarget['addEventListener']
        removeEventListener?: Types.KeventBrowserTarget['removeEventListener']
      }
      target.window = globalThis
      target.addEventListener = (_type, listener) => {
        fixture.listener = listener
      }
      target.removeEventListener = () => {
        fixture.listener = undefined
      }
    },
    /**
     * Simulate a browser key press.
     * @description Dispatches synthetic keydown to captured listener.
     * @param keyValue - Browser key value like Enter or a
     * @param flags - Partial modifier flags to override
     * @example
     * ```ts
     * press('a', { ctrlKey: true })
     * // returns undefined, void function
     * ```
     */
    press(keyValue: string, flags: Partial<Types.KeventBrowserKey> = {}) {
      if (!fixture.listener) {
        return
      }
      fixture.listener(Event.event(keyValue, flags))
    }
  }
  return fixture
})()
