---
sidebar_position: 5
title: Pause and Resume
description: Pausing channels, fades, toggles, and pauses that come from the operating system
---

# Pause and Resume

## Channels

```ts signature
pauseChannel(channelNumber?: number): Promise<void>
resumeChannel(channelNumber?: number): Promise<void>
togglePauseChannel(channelNumber?: number): Promise<void>
isChannelPaused(channelNumber?: number): boolean
```

```ts
await pauseChannel(0);
console.log(isChannelPaused(0)); // true
await resumeChannel(0);
await togglePauseChannel(0);
```

Items that finish or fail while a channel is paused leave the next item waiting, paused.

`resumeChannel` resolves once the browser has accepted or refused playback, or after
`loadTimeoutMs` if it has not answered by then (with `loadTimeoutMs: 0` it waits for the answer).

## A resume that does not start

A resume does not always start: the network may be gone, the browser may refuse a `play()` made
without a user gesture, and iOS can drop a `play()` made while the page is in the background (a
lock-screen press that reaches the page as it wakes). Every kind of resume, with or without a
fade, is handled the same way:

- **Paused again after `loadTimeoutMs`.** A resume that has not started playing after
  `loadTimeoutMs` (15 seconds by default) is paused again: `isChannelPaused` is `true` and
  `onAudioPause` fires, so the next resume works. The item keeps its place and its position, and
  no error is reported. With `loadTimeoutMs: 0` the wait has no limit.
- **Tried again when the page is visible.** A resume made while the page is hidden is played
  again once the page is visible, unless it played or your app paused the channel in the
  meantime. This does not depend on `loadTimeoutMs`: it also happens with `loadTimeoutMs: 0`, and
  after the channel reported paused again (`onAudioResume` then fires a second time). An item
  that had not played yet is kept, paused, instead of failing with `Timeout` while the page stays
  hidden.
- **Refused for lack of a user gesture.** A resume the browser refuses because nothing on the
  page was tapped (one made by a timer, for example) reports an `AutoplayBlocked` error through
  `onAudioError`, one for each refused resume, and leaves the channel paused. It does not start
  on the next tap by itself; the next resume starts it.

`resumeChannel` and `resumeWithFade` also try an item that has never played and is still
[waiting for a user gesture](error-handling#autoplay), so a play button of your own starts it, and
so does the lock screen's for its connected channel.

With `debug: true`, the log says which of these happened.

## Every channel

```ts signature
pauseAllChannels(): Promise<void>
resumeAllChannels(): Promise<void>
togglePauseAllChannels(): Promise<void>
getAllChannelsPauseState(): boolean[]
```

`togglePauseAllChannels` pauses everything if anything is playing, and resumes everything
otherwise.

## Fades

```ts signature
pauseWithFade(fadeType?: FadeType, channelNumber?: number, duration?: number): Promise<void>
resumeWithFade(fadeType?: FadeType, channelNumber?: number, duration?: number): Promise<void>
togglePauseWithFade(fadeType?: FadeType, channelNumber?: number, duration?: number): Promise<void>
pauseAllWithFade(fadeType?: FadeType, duration?: number): Promise<void>
resumeAllWithFade(fadeType?: FadeType, duration?: number): Promise<void>
togglePauseAllWithFade(fadeType?: FadeType, duration?: number): Promise<void>
```

| `FadeType` | Fade out (pause) | Fade in (resume) | Default length |
| ---------- | ---------------- | ---------------- | -------------- |
| `Gentle`   | ease-out         | ease-in          | 800 ms         |
| `Dramatic` | ease-in          | ease-out         | 800 ms         |
| `Linear`   | linear           | linear           | 800 ms         |

```ts
await pauseWithFade(FadeType.Gentle, 0); // fade out over 800 ms, then pause
await resumeWithFade(); // fades back in with the matching curve and length
await pauseWithFade(FadeType.Dramatic, 1, 2000); // custom length
console.log(getFadeConfig(FadeType.Gentle));
```

`resumeWithFade` reuses the fade type and length of the pause unless you pass others. Resuming
(`resumeChannel`, `resumeWithFade`, or toggling) while a fade-out is still running cancels the
pause and fades back in from where the fade-out got to, so rapid clicks never leave audio stuck
or jump in volume. A fade that starts part-way takes the matching share of its length: coming back
from 75% takes a quarter of it. If the sound ends while it is fading out, the channel still pauses:
the next item waits until you resume. Fades are timer-based and finish in background tabs.

## Pausing while the page is hidden

```ts
setQueueConfig({ pauseWhenHidden: true });
```

Playing channels pause when the tab is hidden or the phone is locked, and resume when the page is
visible again. Channels you paused yourself stay paused: before the page was hidden, while it was
hidden (your app, a sleep timer, or the lock-screen pause button), or with a pause that was still
fading out when it was hidden.

Switching the option off resumes the channels it paused, also while the page is still hidden.

## Pauses from the operating system

Phone calls, Siri, unplugged headphones, Control Center and media keys can pause audio without
your code knowing. AudioQ watches for this: the channel reports as paused and `onAudioPause`
fires; playing from the lock screen fires `onAudioResume`. To show the current item there and
handle its buttons, use [`connectMediaSession`](media-session): its play button resumes the
channels the operating system paused, and leaves paused the ones your app paused.
