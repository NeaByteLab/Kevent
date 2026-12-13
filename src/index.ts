import type * as Types from '@app/types.ts'
import Backend from '@app/backend.ts'
import Platform from '@app/platform.ts'

/**
 * Keyboard event module.
 * @description Parses keyboard input and emits normalized key strings.
 */
export default (() => {
  /** Mutable module state across calls */
  const state = {
    callbacks: [] as ((key: string) => void)[],
    disposeBackend: undefined as (() => void) | undefined,
    chordKey: undefined as string | undefined,
    chordTime: 0,
    metaLabel: Platform.metaLabel,
    started: false
  }

  /**
   * Deliver a key string to callbacks.
   * @description Invokes every callback, swallowing errors.
   * @param keyString - Formatted key string to deliver
   * @example
   * ```ts
   * deliver('ctrl+a')
   * // returns undefined, void function
   * ```
   */
  function deliver(keyString: string): void {
    for (const callback of state.callbacks) {
      try {
        callback(keyString)
      } catch {
        void 0
      }
    }
  }

  /**
   * Emit a parsed key event.
   * @description Formats the key, delivers it, and tracks chord.
   * @param parsed - Parsed key event to emit
   * @example
   * ```ts
   * emit(parsedKey)
   * // returns undefined, void function
   * ```
   */
  function emit(parsed: Types.KeventKey): void {
    if (parsed.eventType === 'release') {
      return
    }
    const keyString = formatKey(parsed)
    deliver(keyString)
    if (parsed.eventType === 'repeat') {
      return
    }
    if (!(parsed.ctrlKey || parsed.altKey || parsed.metaKey)) {
      state.chordKey = undefined
      return
    }
    const timestamp = performance.now()
    if (state.chordKey !== undefined && timestamp - state.chordTime <= 500) {
      deliver(state.chordKey + ' ' + keyString)
      state.chordKey = undefined
    } else {
      state.chordKey = keyString
      state.chordTime = timestamp
    }
  }

  /**
   * Format parsed key as a string.
   * @description Joins active modifier labels and the key name.
   * @param parsed - Parsed key event to format
   * @returns Plus-separated modifier and key string
   * @example
   * ```ts
   * const parsedKey = { keyName: 'a', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false, eventType: 'press' }
   * formatKey(parsedKey)
   * // returns 'ctrl+a'
   * ```
   */
  function formatKey(parsed: Types.KeventKey): string {
    let result = ''
    if (parsed.ctrlKey) {
      result += 'ctrl+'
    }
    if (parsed.shiftKey) {
      result += 'shift+'
    }
    if (parsed.altKey) {
      result += 'alt+'
    }
    if (parsed.metaKey) {
      result += state.metaLabel + '+'
    }
    return result + parsed.keyName
  }

  return {
    /** Stop backend and clear all state */
    dispose() {
      state.chordKey = undefined
      state.chordTime = 0
      if (state.disposeBackend) {
        state.disposeBackend()
        state.disposeBackend = undefined
      }
      state.callbacks = []
      state.started = false
      return this
    },

    /**
     * Register a key callback handler.
     * @description Appends the callback to the active callback list.
     * @param callback - Function invoked with each key string
     * @returns The api instance for chaining
     * @throws TypeError when callback is not a function
     * @example
     * ```ts
     * Kevent.on((key) => console.log(key))
     * // returns KeventApi instance
     * ```
     */
    on(callback: (key: string) => void) {
      if (typeof callback !== 'function') {
        throw new TypeError('callback argument must be a function')
      }
      state.callbacks.push(callback)
      return this
    },

    /** Start listening to the active backend */
    start() {
      if (state.started) {
        return this
      }
      state.disposeBackend = Backend.attach(emit)
      state.started = true
      return this
    }
  }
})() as Types.KeventApi

/** Re-export type definitions from types module */
export type * from '@app/types.ts'
