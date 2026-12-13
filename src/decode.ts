import type * as Types from '@app/types.ts'

/**
 * Terminal escape sequence parser.
 * @description Parses stdin bytes into normalized key events.
 */
export default (() => {
  /** Escape byte that starts control sequences */
  const escapeChar = '\x1b'
  /** Modifier set with no flags active */
  const noMod: Types.KeventModifier = {
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false
  }
  /** Maps final bytes to key names */
  const finalMap: Record<string, string> = {
    A: 'up',
    B: 'down',
    C: 'right',
    D: 'left',
    H: 'home',
    F: 'end',
    Z: 'tab',
    M: 'enter',
    P: 'f1',
    Q: 'f2',
    R: 'f3',
    S: 'f4'
  }
  /** Maps kitty codes to key names */
  const kittyMap: Record<number, string> = {
    9: 'tab',
    13: 'enter',
    27: 'escape',
    127: 'backspace',
    57414: 'enter',
    57417: 'left',
    57418: 'right',
    57419: 'up',
    57420: 'down',
    57421: 'pageup',
    57422: 'pagedown',
    57423: 'home',
    57424: 'end',
    57425: 'insert',
    57426: 'delete',
    57358: 'capslock',
    57359: 'scrolllock',
    57360: 'numlock',
    57361: 'printscreen',
    57362: 'pause',
    57363: 'menu',
    57376: 'f13',
    57377: 'f14',
    57378: 'f15',
    57379: 'f16',
    57380: 'f17',
    57381: 'f18',
    57382: 'f19',
    57383: 'f20',
    57384: 'f21',
    57385: 'f22',
    57386: 'f23',
    57387: 'f24',
    57388: 'f25',
    57389: 'f26',
    57390: 'f27',
    57391: 'f28',
    57392: 'f29',
    57393: 'f30',
    57394: 'f31',
    57395: 'f32',
    57396: 'f33',
    57397: 'f34',
    57398: 'f35',
    57399: 'numpad0',
    57400: 'numpad1',
    57401: 'numpad2',
    57402: 'numpad3',
    57403: 'numpad4',
    57404: 'numpad5',
    57405: 'numpad6',
    57406: 'numpad7',
    57407: 'numpad8',
    57408: 'numpad9',
    57409: 'numpaddecimal',
    57410: 'numpaddivide',
    57411: 'numpadmultiply',
    57412: 'numpadsubtract',
    57413: 'numpadadd',
    57415: 'numpadequal',
    57416: 'numpadseparator',
    57427: 'numpadbegin',
    57428: 'mediaplay',
    57429: 'mediapause',
    57430: 'mediaplaypause',
    57431: 'mediareverse',
    57432: 'mediastop',
    57433: 'mediafastforward',
    57434: 'mediarewind',
    57435: 'mediatracknext',
    57436: 'mediatrackprevious',
    57437: 'mediarecord',
    57438: 'lowervolume',
    57439: 'raisevolume',
    57440: 'mutevolume',
    57441: 'leftshift',
    57442: 'leftcontrol',
    57443: 'leftalt',
    57444: 'leftsuper',
    57445: 'lefthyper',
    57446: 'leftmeta',
    57447: 'rightshift',
    57448: 'rightcontrol',
    57449: 'rightalt',
    57450: 'rightsuper',
    57451: 'righthyper',
    57452: 'rightmeta',
    57453: 'isolevel3shift',
    57454: 'isolevel5shift'
  }
  /** Maps tilde codes to key names */
  const tildeMap: Record<number, string> = {
    1: 'home',
    2: 'insert',
    3: 'delete',
    4: 'end',
    5: 'pageup',
    6: 'pagedown',
    7: 'home',
    8: 'end',
    11: 'f1',
    12: 'f2',
    13: 'f3',
    14: 'f4',
    15: 'f5',
    17: 'f6',
    18: 'f7',
    19: 'f8',
    20: 'f9',
    21: 'f10',
    23: 'f11',
    24: 'f12'
  }
  /** Maps control codes to key names */
  const controlMap: Record<number, string> = {
    9: 'tab',
    10: 'enter',
    13: 'enter',
    127: 'backspace'
  }
  /** Kitty protocol sequence pattern */
  const kittyPattern = new RegExp(
    '^' + escapeChar +
      '\\[(\\d+)(?::\\d*)?(?::\\d+)?(?:;(\\d+))?(?::(\\d+))?(?:;[\\d:]+)?u$'
  )
  /** Modified csi sequence pattern */
  const modPattern = new RegExp('^' + escapeChar + '\\[1;(\\d+)(?::(\\d+))?([A-H])$')
  /** Bare csi sequence pattern */
  const csiPattern = new RegExp('^' + escapeChar + '\\[([A-HZ])$')
  /** Tilde sequence pattern */
  const tildePattern = new RegExp('^' + escapeChar + '\\[(\\d+)(?:;(\\d+)(?::(\\d+))?)?~$')
  /** Ss3 function sequence pattern */
  const functionPattern = new RegExp('^' + escapeChar + 'O([A-FHMPQRS])$')

  /**
   * Build a parsed key event.
   * @description Combines name, modifiers, and phase into a key.
   * @param keyName - Normalized key name to assign
   * @param modifier - Modifier flag set to copy
   * @param eventType - Press, repeat, or release phase
   * @returns Constructed parsed key event
   * @example
   * ```ts
   * buildKey('a', noMod)
   * // returns parsed key event
   * ```
   */
  function buildKey(
    keyName: string,
    modifier: Types.KeventModifier,
    eventType: Types.KeventPhase = 'press'
  ): Types.KeventKey {
    return {
      keyName,
      ctrlKey: modifier.ctrlKey,
      altKey: modifier.altKey,
      shiftKey: modifier.shiftKey,
      metaKey: modifier.metaKey,
      eventType
    }
  }

  /**
   * Build a key from modifier params.
   * @description Decodes raw modifier and event values into a key.
   * @param keyName - Normalized key name to assign
   * @param modValue - Raw modifier parameter value
   * @param eventValue - Raw event phase code value
   * @returns Constructed parsed key event
   * @example
   * ```ts
   * buildParams('a', 5, 1)
   * // returns parsed key event
   * ```
   */
  function buildParams(
    keyName: string,
    modValue: number,
    eventValue: number
  ): Types.KeventKey {
    const flags = modValue - 1
    return buildKey(keyName, {
      shiftKey: (flags & 1) !== 0,
      altKey: (flags & 2) !== 0,
      ctrlKey: (flags & 4) !== 0,
      metaKey: (flags & 8) !== 0
    }, eventValue === 2 ? 'repeat' : eventValue === 3 ? 'release' : 'press')
  }

  /** Escape sequence decoder table */
  const rules: Types.KeventRule[] = [
    {
      pattern: kittyPattern,
      resolve(match) {
        const codePoint = Number(match[1] ?? '')
        const modParam = match[2] ? Number(match[2]) : 1
        const eventParam = match[3] ? Number(match[3]) : 1
        if (
          !Number.isFinite(codePoint) || !Number.isFinite(modParam) || !Number.isFinite(eventParam)
        ) {
          return undefined
        }
        return buildParams(
          kittyMap[codePoint] ??
            (codePoint >= 32 && codePoint <= 126
              ? String.fromCodePoint(codePoint).toLowerCase()
              : 'u+' + codePoint),
          modParam,
          eventParam
        )
      }
    },
    {
      pattern: modPattern,
      resolve(match) {
        const keyName = finalMap[match[3] ?? '']
        return keyName
          ? buildParams(
            keyName,
            Number(match[1] ?? ''),
            match[2] !== undefined ? Number(match[2]) : 1
          )
          : undefined
      }
    },
    {
      pattern: csiPattern,
      resolve(match) {
        const letter = match[1] ?? ''
        const keyName = finalMap[letter]
        return keyName ? buildParams(keyName, letter === 'Z' ? 2 : 1, 1) : undefined
      }
    },
    {
      pattern: tildePattern,
      resolve(match) {
        const keyName = tildeMap[Number(match[1] ?? '')]
        return keyName
          ? buildParams(
            keyName,
            match[2] !== undefined ? Number(match[2]) : 1,
            match[3] !== undefined ? Number(match[3]) : 1
          )
          : undefined
      }
    },
    {
      pattern: functionPattern,
      resolve(match) {
        const keyName = finalMap[match[1] ?? '']
        return keyName ? buildParams(keyName, 1, 1) : undefined
      }
    }
  ]

  /**
   * Decode input chunk to a key.
   * @description Handles escape sequences and plain single characters.
   * @param input - Raw input chunk to decode
   * @returns Parsed key event or undefined when unrecognized
   * @example
   * ```ts
   * decode('a')
   * // returns parsed key event
   * ```
   */
  function decode(input: string): Types.KeventKey | undefined {
    if (input.length === 0) {
      return undefined
    }
    const firstCode = input.charCodeAt(0)
    if (input.length === 1) {
      return decodeChar(firstCode, false)
    }
    if (firstCode !== 0x1b) {
      return undefined
    }
    for (const entry of rules) {
      const match = input.match(entry.pattern)
      const result = match && entry.resolve(match)
      if (result) {
        return result
      }
    }
    if (input.length === 2) {
      return decodeChar(input.charCodeAt(1), true)
    }
    return undefined
  }

  /**
   * Decode a single character code.
   * @description Maps char code and alt flag to key.
   * @param charCode - Character code to decode
   * @param altKey - Whether alt modifier is active
   * @returns Parsed key event or undefined when unrecognized
   * @example
   * ```ts
   * decodeChar(97, false)
   * // returns parsed key event
   * ```
   */
  function decodeChar(charCode: number, altKey: boolean): Types.KeventKey | undefined {
    if (charCode === 0x1b) {
      return buildKey('escape', noMod)
    }
    const special = controlMap[charCode]
    if (special) {
      return buildKey(special, { ctrlKey: false, altKey, shiftKey: false, metaKey: false })
    }
    if (charCode >= 0 && charCode <= 26) {
      return buildKey(
        charCode === 0 ? 'space' : String.fromCharCode(charCode + 96),
        { ctrlKey: true, altKey, shiftKey: false, metaKey: false }
      )
    }
    if (charCode >= 32 && charCode <= 126) {
      return buildKey(
        charCode === 32 ? 'space' : String.fromCharCode(charCode).toLowerCase(),
        { ctrlKey: false, altKey, shiftKey: charCode >= 65 && charCode <= 90, metaKey: false }
      )
    }
    return undefined
  }

  /**
   * Match an escape sequence boundary.
   * @description Finds the end of csi, ss3, or alt sequences.
   * @param sequence - Raw escape sequence to inspect
   * @param force - Flush incomplete sequences as escape
   * @returns Match outcome with consumed length and parsed key
   * @example
   * ```ts
   * matchEscape('\x1b[A', true)
   * // returns match result
   * ```
   */
  function matchEscape(sequence: string, force: boolean): Types.KeventMatch {
    const pending: Types.KeventMatch = force
      ? { length: 1, parsed: buildKey('escape', noMod) }
      : { length: 0, parsed: undefined }
    if (sequence.length < 2) {
      return pending
    }
    const nextCode = sequence.charCodeAt(1)
    if (nextCode === 0x5b) {
      for (let index = 2; index < sequence.length; index++) {
        const finalCode = sequence.charCodeAt(index)
        if (finalCode >= 0x40 && finalCode <= 0x7e) {
          return { length: index + 1, parsed: decode(sequence.slice(0, index + 1)) }
        }
      }
      return pending
    }
    if (nextCode === 0x4f) {
      if (sequence.length < 3) {
        return pending
      }
      return { length: 3, parsed: decode(sequence.slice(0, 3)) }
    }
    if (nextCode === 0x1b) {
      return { length: 1, parsed: buildKey('escape', noMod) }
    }
    return { length: 2, parsed: decode(sequence.slice(0, 2)) }
  }

  return {
    /**
     * Drain parsed keys from a buffer.
     * @description Splits escape sequences and plain chars, invoking the handler.
     * @param buffer - Raw input buffer to consume
     * @param handler - Receiver of each parsed key event
     * @param force - Flush incomplete escape sequences as escape
     * @returns Remaining unconsumed buffer text
     * @example
     * ```ts
     * consume('\x1b[A', emit, true)
     * // returns remaining buffer string
     * ```
     */
    consume(
      buffer: string,
      handler: (parsed: Types.KeventKey) => void,
      force: boolean
    ): string {
      let offset = 0
      while (offset < buffer.length) {
        if (buffer.charCodeAt(offset) === 0x1b) {
          const remaining = buffer.slice(offset)
          const matched = matchEscape(remaining, force)
          if (matched.length === 0) {
            return remaining
          }
          if (matched.parsed) {
            handler(matched.parsed)
          }
          offset += matched.length
        } else {
          const parsed = decodeChar(buffer.charCodeAt(offset), false)
          if (parsed) {
            handler(parsed)
          }
          offset += 1
        }
      }
      return ''
    }
  }
})()
