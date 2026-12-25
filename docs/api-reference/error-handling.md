---
sidebar_position: 10
title: Error Handling
description: What can fail, how it is reported, and how to retry
---

# Error Handling

## What happens when audio fails

- A failing **current** item is reported through `onAudioError` once and skipped; the next item
  plays. Its `finished` settles with `'error'`.
- A **waiting** item that fails while preloading is removed right away, without touching the item
  that is playing.
- An item that has never played and has not started within `loadTimeoutMs` (15 s by default)
  fails with `Timeout`. A resume that does not start in time is not an error: the channel reports
  paused again (see [A resume that does not start](pause-resume#a-resume-that-does-not-start)).
- **Blocked autoplay is not a failure**: the item keeps its place and one `AutoplayBlocked` error
  is reported (see [Autoplay](#autoplay)).
- There are no automatic retries.

```ts signature
onAudioError(channelNumber: number, callback: AudioErrorCallback): Unsubscribe
offAudioError(channelNumber?: number, callback?: AudioErrorCallback): void
```

## AudioErrorType

| Type              | Meaning                                                         |
| ----------------- | --------------------------------------------------------------- |
| `AutoplayBlocked` | The browser needs a user interaction first. The item is kept.   |
| `Network`         | The file could not be downloaded.                               |
| `Decode`          | The file is corrupt or truncated.                               |
| `Unsupported`     | The browser cannot play this format or source.                  |
| `Timeout`         | Playback did not start within `loadTimeoutMs`.                  |
| `Abort`           | The browser aborted loading.                                    |
| `Unknown`         | Anything else.                                                  |

Types come from the browser's error codes and names, never from message text.

Each error (`AudioErrorInfo`) carries the item's `id`, `src`, `fileName` and `metadata`, the
underlying `error`, a `timestamp`, and `remainingInQueue`: the items waiting behind the failing
one. A failed item is removed; one blocked by autoplay stays at the front.

## Autoplay

Browsers block audio until the user has interacted with the page.

- An item that has never played **waits**: it keeps its place at the front, one `AutoplayBlocked`
  error is reported for it, and it starts on the next click, tap or key press. `unlockAudio()`
  starts it from your own handler, and so do `resumeChannel`, `resumeWithFade` and, for its
  connected channel, the lock-screen play button. The load timeout does not run while it waits.
- A **resume** the browser refuses for the same reason (one made by a timer, for example) reports
  `AutoplayBlocked` too, once for each refused resume, and leaves the channel paused. A tap on the
  page does not start it; the next resume does.

## Examples

Show a "tap to enable sound" hint:

```ts
onAudioError(0, (error) => {
  if (error.errorType === AudioErrorType.AutoplayBlocked) console.log('Tap anywhere to enable sound');
});
```

Retry network errors (re-queue the same source):

```ts
const attempts = new Map<string, number>();
onAudioError(0, (error) => {
  const tries = attempts.get(error.src) ?? 0;
  if (error.errorType === AudioErrorType.Network && tries < 3) {
    attempts.set(error.src, tries + 1);
    setTimeout(() => void queueAudio(error.src, error.channelNumber, { addToFront: true }), 1000);
  }
});
```

Fall back to another format:

```ts
onAudioError(0, (error) => {
  if (error.errorType === AudioErrorType.Unsupported && error.src.endsWith('.ogg')) {
    void queueAudio(error.src.replace(/\.ogg$/, '.mp3'), error.channelNumber, { addToFront: true });
  }
});
```

## Errors thrown by calls

| Call                                                          | Throws / rejects                                                                  |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `queueAudio` with an empty source                             | `TypeError`                                                                       |
| Queueing on, subscribing to or configuring an invalid channel | `RangeError` (also the `channel` of `connectMediaSession`)                        |
| Invalid options or config                                     | `RangeError` (for example `endAt` before `startAt`, or a gap above 2147483647 ms) |
| A sprite's `play` with a name the sprite does not have        | `RangeError`                                                                      |
| Queue full                                                    | `Error` (unless `dropOldestWhenFull`)                                             |
| `queueAudio` on a server                                      | `Error` explaining that a browser is needed                                       |

Functions that read or control a channel (`pauseChannel`, `stopAllAudioInChannel`,
`getCurrentAudioInfo`, ...) treat a channel number the queue does not have as an unused channel.
Queue manipulation functions never throw; they return `{ success: false, error }`.
