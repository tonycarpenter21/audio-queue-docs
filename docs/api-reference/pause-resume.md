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

`resumeChannel` resolves once the browser accepted or refused playback (at most `loadTimeoutMs`).
If iOS drops a resume made while the page is hidden, audioq plays it again once the page is
visible. If the browser refuses it, or it still has not started after `loadTimeoutMs`, the channel
reports paused again, so a later resume works.
Items that finish or fail while a channel is paused leave the next item waiting, paused.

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

## Pauses from the operating system

Phone calls, Siri, unplugged headphones, Control Center and media keys can pause audio without
your code knowing. AudioQ watches for this: the channel reports as paused and `onAudioPause`
fires; playing from the lock screen fires `onAudioResume`. To show the current item there, use
[`connectMediaSession`](media-session).
