---
sidebar_position: 5
title: Browser Compatibility
description: Supported browsers and platform notes
---

# Browser Compatibility

AudioQ supports browsers from 2020 onwards (it is compiled to ES2020):

| Browser          | Minimum version |
| ---------------- | --------------- |
| Chrome, Edge     | 80              |
| Firefox          | 74              |
| Safari (macOS)   | 13.1            |
| Safari (iOS)     | 13.4            |
| Samsung Internet | 13              |

Node.js can import AudioQ (for server-side rendering) but cannot play audio; `queueAudio` explains
this with an error if called on the server.

The package itself is ES2020 code. A build tool that cannot parse it (webpack 4) has to pass it
through Babel; see [Build tools and TypeScript](installation#build-tools-and-typescript).

## Autoplay rules

Every modern browser blocks audio until the user has interacted with the page. AudioQ handles
this for you:

- The blocked item stays queued and an `AutoplayBlocked` error is reported once.
- Playback starts on the next click, tap or key press (the events that grant permission).
- `unlockAudio()` does the same from your own handler, and so does `resumeChannel`.
- A resume the browser refuses for the same reason (one made by a timer, for example) reports
  `AutoplayBlocked` and leaves the channel paused, so the next resume starts it.

## iOS and iPadOS

- **Volume:** iOS ignores `HTMLAudioElement.volume`. On iOS AudioQ routes a sound through the
  Web Audio API while its volume is between 0 and 1, so volume, fades and ducking work.
  Cross-origin files need `crossOrigin: 'anonymous'` and CORS headers for this; without them they
  play at full volume (never silently). See
  [iOS and Web Audio](../api-reference/configuration#ios-and-web-audio).
- **Crossfades:** a sound at full volume is not routed, so by default the next item starts when
  the current one ends. A crossfade on iOS needs `setChannelWebAudio(channel, 'force')`, and a
  routed channel goes silent while the phone is locked. See
  [Crossfade](../api-reference/playback-controls#crossfade).
- **Interruptions:** phone calls, Siri and Control Center pause audio. AudioQ notices, reports the
  channel as paused, and fires `onAudioPause`; playing from the lock screen fires `onAudioResume`.
- **Resuming in the background:** iOS can drop a `play()` made while the page is hidden (a
  lock-screen press that reaches the page as it wakes). AudioQ plays such a resume again once the
  page is visible, and a resume that has not started after `loadTimeoutMs` reports paused again.
  See [A resume that does not start](../api-reference/pause-resume#a-resume-that-does-not-start).
- **Capacitor and Ionic apps** (`capacitor://` pages) get Web Audio volume control too.

## Android

- Chrome may delay loading media in background tabs. If items time out there, raise
  `loadTimeoutMs` or use `pauseWhenHidden`.
- Unplugging headphones pauses audio; AudioQ reports it like any other OS pause.

## Formats

AudioQ plays whatever the browser's `<audio>` element plays. MP3 and AAC (M4A) work everywhere;
Opus/WebM and Ogg Vorbis work everywhere except some older Safari versions; WAV works everywhere
but is large.
