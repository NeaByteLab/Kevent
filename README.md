<div align="center">

<img src="./assets/preview.webp" alt="ChatMark Preview" width="100%">

</div>

## What is Kevent?

Kevent is a keyboard event parser that emits normalized key strings. It captures raw keyboard input from Node, Deno, or the browser, parses terminal escape sequences and DOM key events, and emits key strings like `ctrl+shift+p` or `ctrl+k ctrl+c` to a callback.

## Installation

**Deno:**

```bash
deno add npm:@neabyte/kevent
```

**npm:**

```bash
npm install @neabyte/kevent
```

**CDN (jsDelivr/esm.sh):**

```html
<script type="module">
  import Kevent from 'https://cdn.jsdelivr.net/npm/@neabyte/kevent/dist/index.mjs'
</script>
```

Or via [esm.sh](https://esm.sh):

```html
<script type="module">
  import Kevent from 'https://esm.sh/@neabyte/kevent'
</script>
```

## Usage

```ts
import Kevent from '@neabyte/kevent'

// Start listening to the active backend
Kevent.start()

// Receive normalized key strings
Kevent.on(key => {
  console.log(key)
  // ctrl+shift+p
  // ctrl+k ctrl+c
  // alt+up
  // f5
  // cmd+k cmd+s
})

// Tear down when done
Kevent.dispose()
```

The callback receives one key string per key press. Modifier labels are joined with `+` in fixed order `ctrl+shift+alt+meta`, followed by the key name. When two chord-eligible keys are pressed within 500 milliseconds, the second press also emits a chord string that joins both keys with a space, like `ctrl+k ctrl+c`.

## API

### start

```ts
Kevent.start()
```

Starts listening to the active backend by detecting the environment automatically and binding either the terminal stdin parser or the browser keydown listener. Calling `start` twice is a no-op.

- Returns: `<KeventApi>` the instance, for chaining.

### on

```ts
Kevent.on(callback)
```

Registers a callback invoked with each normalized key string. Multiple callbacks are supported and invoked in registration order. Callback errors are swallowed so one failing callback does not block others.

- `callback` `<(key: string) => void>`: Function invoked with each key string.
- Returns: `<KeventApi>` the instance, for chaining.
- Throws: `TypeError` when `callback` is not a function.

### dispose

```ts
Kevent.dispose()
```

Stops the backend, removes all listeners, clears chord state, and restores stdin raw mode to its pre-attach value. Safe to call without a prior `start`.

- Returns: `<KeventApi>` the instance, for chaining.

## Key Format

Modifiers are joined with `+` in fixed order before the key name, and the meta key label depends on the platform.

| Modifier | macOS   | Windows | Linux   |
| -------- | ------- | ------- | ------- |
| ctrl     | `ctrl`  | `ctrl`  | `ctrl`  |
| shift    | `shift` | `shift` | `shift` |
| alt      | `alt`   | `alt`   | `alt`   |
| meta     | `cmd`   | `win`   | `meta`  |

| Output             | Keys pressed                      |
| ------------------ | --------------------------------- |
| `ctrl+shift+p`     | Ctrl+Shift+P                      |
| `ctrl+k ctrl+c`    | Ctrl+K, then Ctrl+C within 500 ms |
| `alt+up`           | Alt+Arrow Up                      |
| `shift+alt+down`   | Shift+Alt+Arrow Down              |
| `ctrl+alt+n`       | Ctrl+Alt+N                        |
| `f5`               | F5                                |
| `ctrl+shift+alt+f` | Ctrl+Shift+Alt+F                  |
| `cmd+k cmd+s`      | Cmd+K, then Cmd+S on macOS        |
| `ctrl+,`           | Ctrl+Comma                        |
| `shift+escape`     | Shift+Escape                      |

A chord requires ctrl, alt, or meta to be held, so shift-only keys never form chords. Plain keys clear any pending chord, while repeat events emit only the single key without forming a chord, and release events never emit.

## Supported Keys

| Category      | Keys                                                                                                                                                      |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arrows        | `up` `down` `left` `right`                                                                                                                                |
| Navigation    | `home` `end` `pageup` `pagedown` `insert` `delete`                                                                                                        |
| Editing       | `enter` `tab` `backspace` `escape` `space`                                                                                                                |
| Function keys | `f1` through `f35`                                                                                                                                        |
| Lock keys     | `capslock` `scrolllock` `numlock`                                                                                                                         |
| Special       | `printscreen` `pause` `menu`                                                                                                                              |
| Numpad        | `numpad0` through `numpad9` `numpaddecimal` `numpaddivide` `numpadmultiply` `numpadsubtract` `numpadadd` `numpadequal` `numpadseparator` `numpadbegin`    |
| Media         | `mediaplay` `mediapause` `mediaplaypause` `mediareverse` `mediastop` `mediafastforward` `mediarewind` `mediatracknext` `mediatrackprevious` `mediarecord` |
| Volume        | `lowervolume` `raisevolume` `mutevolume`                                                                                                                  |
| Modifiers     | `leftshift` `leftcontrol` `leftalt` `leftsuper` `lefthyper` `leftmeta` `rightshift` `rightcontrol` `rightalt` `rightsuper` `righthyper` `rightmeta`       |

Any printable character from `a` through `z`, `0` through `9`, or punctuation emits its lowercased name. Ctrl plus a letter yields `ctrl+letter`, and alt plus a character yields `alt+character`.

## Backends

### Terminal (Node and Deno)

Reads `process.stdin` in raw mode and parses ANSI, CSI, SS3, tilde, and kitty keyboard protocol escape sequences. Works with [Ghostty](https://ghostty.org), [Kitty](https://sw.kovidgoyal.net/kitty/), [xterm](https://invisible-island.net/xterm/), [Windows Terminal](https://github.com/microsoft/terminal), [iTerm2](https://iterm2.com), and [Alacritty](https://alacritty.org). Incomplete escape sequences are flushed as plain escape after a 30 millisecond timeout.

### Browser

Binds a capture-phase `keydown` listener on the global target via `addEventListener('keydown', listener, true)`. Reads `key`, `ctrlKey`, `altKey`, `shiftKey`, `metaKey`, and `repeat` from each DOM keyboard event. The listener is removed on `dispose`.

## Testing

```bash
deno task check
```

```bash
deno task test
```

## License

This project is licensed under the MIT license. See the [LICENSE](LICENSE) file for details.
