# Mono EQ

A black-and-white 10-band equalizer for your browser tabs. Shape the sound of any tab in real time: pick a preset, drag a few sliders, and watch the spectrum react.

Works in Chrome, Edge, and other Chromium browsers (Manifest V3).

## Why Mono EQ
<img width="433" height="596" alt="image" src="https://github.com/user-attachments/assets/517fdb66-88c5-4597-b9dc-4852a90c5491" />

- **Works on any site.** Audio is captured at the tab level, so YouTube, Spotify Web, SoundCloud, Twitch, streaming services, and games are all supported. No per-site setup.
- **Your choice of scope.** Equalize every tab, or pick only the tabs you want.
- **Ready in one click.** 16 built-in presets cover most listening situations.
- **Flexible when you need it.** Every band has its own frequency, Q factor, and filter type, plus preamp and limiter.
- **Honest visual feedback.** A live spectrum and a response curve show exactly what the equalizer is doing.
- **Calm, readable design.** Monochrome interface with soft greys instead of harsh white, so it stays easy on the eyes. Animations are smooth and respect the system "reduce motion" setting.
- **Private by design.** Audio is processed locally in your browser. Nothing is recorded, uploaded, or sent anywhere, and the extension makes no network requests.
- **English and Russian.** Switch the interface language with one button.

## Features

### Equalizer

- 10 bands: 32 Hz, 64 Hz, 125 Hz, 250 Hz, 500 Hz, 1 kHz, 2 kHz, 4 kHz, 8 kHz, 16 kHz
- ±12 dB per band
- Drag a slider, scroll over it with the mouse wheel, or drag directly on the response curve
- Double-click a slider to reset that band

### Fine tuning
<img width="431" height="594" alt="image" src="https://github.com/user-attachments/assets/4de23aaf-9189-4766-a0a0-7af14d1eb45a" />

- Per-band frequency (20 Hz – 20 kHz)
- Per-band Q factor (0.1 – 10)
- Per-band filter type: low shelf, peaking, high shelf
- Preamp (±12 dB)
- Limiter to prevent clipping when boosting

### Presets

Built-in: Flat, Bass Boost, Bass Cut, Treble Boost, Vocal, Rock, Pop, Jazz, Classical, Electronic, Hip-Hop, Speech, Cinema, Lounge, Night, Loudness.

You can also save your own presets and delete them later.

### Tab selection
<img width="439" height="602" alt="image" src="https://github.com/user-attachments/assets/a906b107-aa24-4225-a6b0-92945b9cdbfe" />

- **All tabs** – every tab the extension has access to
- **Selected** – a list of open tabs with switches; tabs that are playing sound are marked with an animated indicator

### Interface

- Live spectrum analyzer behind the response curve
- Smooth transitions when changing presets or switching modes
- On/off button that bypasses the equalizer instantly
- English / Russian language switch

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the project folder (the one containing `manifest.json`).
5. Pin the Mono EQ icon to the toolbar.

## Usage

1. Open a tab that plays audio and click the Mono EQ icon.
2. Choose **All tabs** or **Selected**.
3. Pick a preset or adjust the sliders.
4. Open **Fine tuning** to change a band's frequency, Q, or type, or to save your own preset.

## Good to know

Chrome only allows an extension to capture a tab's audio after the extension has been opened on that tab at least once. After that, Mono EQ remembers the tab until it is reloaded or closed. In practice:

- In **All tabs** mode, tabs you have already opened Mono EQ on are equalized, and playing tabs are picked up automatically when Chrome allows it.
- If you select a tab in the list that Chrome does not allow yet, Mono EQ asks you to open the extension on that tab once.
- Browser internal pages (`chrome://`, the Web Store) cannot be captured.

Equalization is applied to the sound of the whole tab. The extension changes only what you hear; it does not modify the page or the original audio.

## Permissions

| Permission   | Why it is needed                                                                          |
| ------------ | ----------------------------------------------------------------------------------------- |
| `tabCapture` | Capture the audio stream of a tab                                                         |
| `offscreen`  | Run the audio processing in a hidden document, since service workers have no audio engine |
| `storage`    | Save your settings and custom presets locally                                             |
| `tabs`       | Show tab titles and icons, and detect which tabs are playing sound                        |
| `activeTab`  | Allow capture on the tab where you opened the extension                                   |

## How it works

All tab audio goes through one chain built with the Web Audio API:

```
tab audio → mix → preamp → 10 biquad filters → limiter → analyser → speakers
```

- `popup.*` – the interface: sliders, presets, spectrum, tab list
- `background.js` – service worker that manages which tabs are captured
- `offscreen.*` – the audio engine and spectrum analysis
- Settings live in `chrome.storage.local`

## Project structure

```
manifest.json
background.js
offscreen.html
offscreen.js
popup.html
popup.css
popup.js
icons/
```

## Browser support

Chrome 116 or newer, and other Chromium-based browsers with the `tabCapture` and `offscreen` APIs. Firefox and Safari are not supported.
