/**
 * Public keyboard event api.
 * @description Entry point for binding and emitting keys.
 */
export interface KeventApi {
  /** Stop backend and clear all state */
  dispose(): this
  /** Register a key callback handler */
  on(callback: (key: string) => void): this
  /** Start listening to the active backend */
  start(): this
}

/**
 * Browser keyboard event shape.
 * @description Mirrors the dom KeyboardEvent fields used.
 */
export interface KeventBrowserKey {
  /** Key value like Enter or a */
  key: string
  /** Control key held down */
  ctrlKey: boolean
  /** Alt or option key held down */
  altKey: boolean
  /** Shift key held down */
  shiftKey: boolean
  /** Meta or cmd or win held */
  metaKey: boolean
  /** Key is an autorepeat event */
  repeat: boolean
}

/**
 * Browser event target shape.
 * @description Add and remove keydown listeners on dom targets.
 */
export interface KeventBrowserTarget {
  /** Add event listener to target */
  addEventListener(
    type: string,
    listener: (event: KeventBrowserKey) => void,
    capture: boolean
  ): void
  /** Remove event listener from target */
  removeEventListener(
    type: string,
    listener: (event: KeventBrowserKey) => void,
    capture: boolean
  ): void
}

/**
 * Host environment global shape.
 * @description Minimal navigator, process, and window picks for detection.
 */
export interface KeventHost {
  /** Browser navigator interface */
  navigator?: { platform?: string; userAgent?: string }
  /** Host process global */
  process?: KeventProcess
  /** Window global reference */
  window?: unknown
}

/**
 * Normalized keyboard key event.
 * @description Holds parsed key name and modifier flags.
 */
export interface KeventKey {
  /** Resolved name like enter or f5 */
  keyName: string
  /** Control key held down */
  ctrlKey: boolean
  /** Alt or option key held down */
  altKey: boolean
  /** Shift key held down */
  shiftKey: boolean
  /** Meta or cmd or win held */
  metaKey: boolean
  /** Press, repeat, or release phase */
  eventType: KeventPhase
}

/** Escape sequence match outcome */
export interface KeventMatch {
  /** Consumed byte length, zero when pending */
  length: number
  /** Parsed key or undefined when unknown */
  parsed: KeventKey | undefined
}

/**
 * Keyboard modifier flag set.
 * @description Tracks ctrl, alt, shift, and meta states.
 */
export interface KeventModifier {
  /** Shift key held down */
  shiftKey: boolean
  /** Alt or option key held down */
  altKey: boolean
  /** Control key held down */
  ctrlKey: boolean
  /** Meta or cmd or win held */
  metaKey: boolean
}

/**
 * Host platform detection result.
 * @description Identifies browser, node, and operating system.
 */
export interface KeventPlatform {
  /** Running inside a browser environment */
  browser: boolean
  /** Running inside node or deno backend */
  node: boolean
  /** Running on macos operating system */
  macos: boolean
  /** Running on windows operating system */
  windows: boolean
  /** Running on linux operating system */
  linux: boolean
  /** Label for the meta key name */
  metaLabel: string
}

/**
 * Process global shape.
 * @description Exposes platform and stdin used by backends.
 */
export interface KeventProcess {
  /** Host platform identifier */
  platform?: string
  /** Optional standard input stream */
  stdin?: KeventStdin
}

/**
 * Escape sequence decoder rule.
 * @description Pattern and resolver for one decode path.
 */
export interface KeventRule {
  /** Regular expression that matches the sequence */
  pattern: RegExp
  /** Builds parsed key from match */
  resolve(match: RegExpMatchArray): KeventKey | undefined
}

/**
 * Node standard input stream shape.
 * @description Minimal stdin interface for raw mode reading.
 */
export interface KeventStdin {
  /** Stream is a tty device */
  isTTY: boolean
  /** Raw mode currently enabled */
  isRaw: boolean
  /** Toggle raw mode on or off */
  setRawMode(enable: boolean): void
  /** Resume reading from the stream */
  resume(): void
  /** Pause reading from the stream */
  pause(): void
  /** Set text encoding of the stream */
  setEncoding(encoding: string): void
  /** Register a data event listener */
  on(event: 'data', listener: (data: string) => void): void
  /** Remove a data event listener */
  off(event: 'data', listener: (data: string) => void): void
}

/** Keyboard event phase lifecycle */
export type KeventPhase = 'press' | 'repeat' | 'release'
