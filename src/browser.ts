import type * as Types from '@app/types.ts'

/**
 * Browser keyboard event decoder.
 * @description Converts dom events into parsed key events.
 */
export default (() => {
  /** Maps browser keys to key names */
  const browserMap: Record<string, string> = {
    ' ': 'space',
    Enter: 'enter',
    Escape: 'escape',
    Backspace: 'backspace',
    Tab: 'tab',
    Delete: 'delete',
    Insert: 'insert',
    Home: 'home',
    End: 'end',
    PageUp: 'pageup',
    PageDown: 'pagedown',
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ContextMenu: 'menu',
    CapsLock: 'capslock',
    ScrollLock: 'scrolllock',
    NumLock: 'numlock',
    PrintScreen: 'printscreen',
    Pause: 'pause'
  }

  return {
    /**
     * Normalize a browser keyboard event.
     * @description Resolves the key name and copies modifier flags.
     * @param event - Browser keyboard event to read
     * @returns Parsed key event or undefined when unsupported
     * @example
     * ```ts
     * browserKey(domEvent)
     * // returns parsed key event
     * ```
     */
    browserKey(event: Types.KeventBrowserKey): Types.KeventKey | undefined {
      const source = event.key
      if (!source) {
        return undefined
      }
      let keyName = browserMap[source]
      if (!keyName) {
        if (source.length === 1) {
          const charCode = source.charCodeAt(0)
          keyName = charCode >= 65 && charCode <= 90
            ? source.toLowerCase()
            : charCode >= 32 && charCode <= 126
            ? source
            : undefined
        } else if (source.startsWith('F')) {
          const functionNumber = Number(source.slice(1))
          keyName = functionNumber >= 1 && functionNumber <= 20 ? 'f' + functionNumber : undefined
        }
        if (!keyName) {
          return undefined
        }
      }
      return {
        keyName,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        metaKey: event.metaKey,
        eventType: event.repeat ? 'repeat' : 'press'
      }
    }
  }
})()
