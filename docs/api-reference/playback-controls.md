---
sidebar_position: 3
title: Playback Controls
description: Seeking, speed, resume position, repeat, gaps, crossfade and history
---

# Playback Controls

## Seeking

```ts signature
seekTo(channelNumber: number, positionMs: number): boolean
seekBy(channelNumber: number, offsetMs: number): boolean
```

Both return `false` when the channel has no item or the position is not a finite number.
Positions are milliseconds in the file, like `currentTime`, and are clamped to the file.

```ts
seekTo(0, 60000); // 1:00
seekBy(0, 15000); // forward 15 s
seekBy(0, -15000); // back 15 s
```

An item with `endAt` is a [segment](sprites-and-cues#segments): its seeks are clamped to the
segment instead, from `startAt` to `endAt`. `seekTo(channel, 0)` restarts it at its own start, and
seeking to its end or beyond ends it, as reaching `endAt` does.

### A scrubber

`progress` runs from 0 to 1 across what the item plays: the whole file, or the segment of an item
with `endAt`. `currentTime` and `duration` are always positions in the file. So a bar that shows
`progress` maps a click back like this:

```ts
// x is where the user clicked on the bar, from 0 (left edge) to 1 (right edge).
const scrubFile = (x: number): boolean => {
  const info = getCurrentAudioInfo(0);
  return info ? seekTo(0, x * info.duration) : false;
};

// An item with endAt: the bar covers the segment, not the file.
const line = { endAt: 4200, startAt: 3000 };
await queueAudio('/voice/all-lines.mp3', 2, line);
const scrubSegment = (x: number): boolean =>
  seekTo(2, line.startAt + x * (line.endAt - line.startAt));
```

## Start position

Use `startAt` to resume where a listener left off:

```ts
const saved = Number(localStorage.getItem('episode-42') ?? 0);
await queueAudio('/episodes/42.mp3', 0, { startAt: saved });
onAudioProgress(0, (info) => localStorage.setItem('episode-42', String(info.currentTime)));
```

`startAt` by itself is only where playback begins: the listener can seek back before it, and
`progress` covers the whole file.

## Speed

```ts signature
setPlaybackRate(channelNumber: number, rate: number): void
getPlaybackRate(channelNumber?: number): number
```

Speeds are clamped to `PLAYBACK_RATE_RANGE` (0.25 to 4) and keep the pitch. An item's own
`playbackRate` option multiplies the channel speed.

```ts
setPlaybackRate(0, 1.5);
await queueAudio('/slow-intro.mp3', 0, { playbackRate: 0.8 }); // plays at 1.2
console.log(getPlaybackRate(0), getCurrentAudioInfo(0)?.playbackRate);
```

## Repeat

```ts signature
setRepeatMode(channelNumber: number, mode: RepeatMode): void
getRepeatMode(channelNumber?: number): RepeatMode
```

| Mode    | When an item ends                                   |
| ------- | --------------------------------------------------- |
| `'off'` | The next item plays (default).                      |
| `'one'` | The same item plays again.                          |
| `'all'` | The item moves to the end, so the queue repeats.    |

Each play-through fires its own start and complete events. With `'all'`, an item that is skipped
(`stopCurrentAudioInChannel`, the lock screen's next button) moves to the end of the queue as
well, so the whole queue keeps repeating. An item that fails leaves the rotation, and stopping the
channel (`stopAllAudioInChannel`, or `interrupt`) clears it. With `'one'`, skipping moves on to the
next item.

## Gaps

```ts signature
setChannelGap(channelNumber: number, gapMs: number): void
getChannelGap(channelNumber?: number): number
```

Adds silence between items, for example between quiz questions or language-course phrases.

```ts
setChannelGap(2, 1500);
```

The gap is a number of milliseconds from 0 (no gap) to 2147483647, the longest a browser timer can
wait; anything else throws a `RangeError`. With repeat mode `'one'` the gap comes between the
repeats, and it is silent there too, also for a segment. No cue fires during a gap.

## Crossfade

```ts signature
setCrossfade(channelNumber: number, crossfadeMs: number): void
getCrossfade(channelNumber?: number): number
```

Near the end of each item the next one starts and fades in while the current one fades out. The
overlap is at most half of an item's length, and is not used for looping items or with repeat
mode `'one'`. A short crossfade (about 50 ms) hides the small gap between tracks.

iOS ignores element volume, so there the fading needs Web Audio. With `webAudio` `'auto'` (the
default) or `'off'`, a sound that is not routed through Web Audio cannot fade out, so on iOS the
next item starts when the current one ends instead (with `debug: true`, the log says so).
`setChannelWebAudio(channel, 'force')` crossfades on iOS too, but a routed channel goes silent
while the phone is locked (see [iOS and Web Audio](configuration#ios-and-web-audio)).

```ts
setCrossfade(0, 4000);
```

## History

```ts signature
getHistory(channelNumber?: number): HistoryEntry[]
clearHistory(channelNumber?: number): void
```

The last `historySize` (default 20) finished items per channel, oldest first. Each entry has the
item's `id`, `src`, `fileName`, `metadata`, the `reason` it finished, `playedMs`, and `finishedAt`.

`playedMs` is the audio that was heard, in milliseconds of the file, not the position the item
reached: `startAt` and seeks are not counted, every pass of a loop is, and with repeat mode
`'one'` each play-through reports its own. An episode resumed at 12:34 and stopped a minute later
reports 60000; a segment that played through reports its own length; an item stopped before it
started reports 0. Because it counts the file, a minute of listening at double speed is 120000.
The complete event carries the same number.

```ts
for (const entry of getHistory(0)) {
  const completed = entry.reason === 'ended';
  console.log(entry.fileName, completed ? 'finished' : `left after ${entry.playedMs} ms of audio`);
}
setQueueConfig({ historySize: 100 }); // 0 turns history off
```
