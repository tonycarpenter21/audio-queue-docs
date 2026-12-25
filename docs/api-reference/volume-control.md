---
sidebar_position: 6
title: Volume
description: Channel, item and global volume, and volume transitions
---

# Volume

The volume you hear is the product of independent parts, so changing one never overwrites
another:

**channel volume × item volume × global volume × ducking × fade**

```ts
await setChannelVolume(0, 0.8); // channel
await queueAudio('/sfx/quiet.mp3', 0, { volume: 0.5 }); // item: plays at 0.4
await setGlobalVolume(0.5); // master: now 0.2
console.log(getCurrentAudioInfo(0)?.volume); // 0.2, the effective output volume
```

## Channel volume

```ts signature
setChannelVolume(channelNumber: number, volume: number, transitionDuration?: number, easing?: EasingType): Promise<void>
getChannelVolume(channelNumber?: number): number
getAllChannelsVolume(): number[]
setAllChannelsVolume(volume: number): Promise<void>
```

Volumes are clamped to 0-1; `NaN` leaves the volume unchanged. Setting a volume works on idle
channels too and applies to what plays next.

```ts
await setChannelVolume(1, 0.3);
await setChannelVolume(1, 1, 500, EasingType.EaseIn); // over 500 ms
await setAllChannelsVolume(0.7);
console.log(getAllChannelsVolume()); // one entry per channel up to the highest used
```

## Transitions

```ts signature
transitionVolume(channelNumber: number, targetVolume: number, duration?: number, easing?: EasingType): Promise<void>
cancelVolumeTransition(channelNumber: number): void
cancelAllVolumeTransitions(): void
```

`transitionVolume` is `setChannelVolume` with a duration (default 250 ms). A new transition
replaces a running one; canceling stops it where it is. A transition waits while its channel is
paused and continues on resume, so a fade-out is not used up during a pause.

```ts
void transitionVolume(0, 0, 3000, EasingType.Linear); // slow fade to silence
cancelVolumeTransition(0); // stop halfway
```

Easing types: `EasingType.Linear`, `EaseIn`, `EaseOut` (default), `EaseInOut`.

## Global volume

```ts signature
setGlobalVolume(volume: number): Promise<void>
getGlobalVolume(): number
```

A master volume that multiplies every channel. `destroyAllChannels()` resets it to 1.

## Muting

```ts signature
setMuted(muted: boolean): void
isMuted(): boolean
setChannelMuted(channelNumber: number, muted: boolean): void
isChannelMuted(channelNumber?: number): boolean
```

Muting keeps every volume, so unmuting restores the mix exactly. Audio keeps playing while muted
(use pausing to stop it). Muting is instant; a crossfade's fading tail goes silent too.

```ts
setMuted(!isMuted()); // a mute button for everything
setChannelMuted(0, true); // just the music
console.log(isChannelMuted(0), getChannelVolume(0)); // true, and the volume is unchanged
```

`getCurrentAudioInfo().volume` reports 0 while muted. `destroyAllChannels()` unmutes.

## Stereo panning

```ts signature
setChannelPan(channelNumber: number, pan: number): void
getChannelPan(channelNumber?: number): number
```

Places a channel from -1 (left) through 0 (center) to 1 (right), for example footsteps or a
character speaking from one side. Values outside are clamped; `NaN` throws a `RangeError`.

```ts
setChannelPan(1, -0.8);
await queueAudio('/sfx/footsteps.mp3', 1);
setChannelPan(1, 0.8); // moves while playing
```

Panning routes the channel through the Web Audio API, so it works for same-origin audio,
[preloaded](preloading) files, and CORS audio queued with `crossOrigin: 'anonymous'`. Other
audio plays centered and a warning is logged, once per item. It is ignored when `webAudio` is
`'off'` and in browsers without `StereoPannerNode` (Safari before 14.1).

## Visualizers and level meters

```ts signature
getChannelAnalyzer(channelNumber: number): AnalyserNode | undefined
```

Returns the browser's own [`AnalyserNode`](https://developer.mozilla.org/docs/Web/API/AnalyserNode)
for a channel, measuring what it plays after volume, fades and panning (crossfades included).
Each channel has one; repeated calls return the same node. Tune it with `fftSize` and
`smoothingTimeConstant`.

```ts
const analyzer = getChannelAnalyzer(0);
if (analyzer) {
  analyzer.fftSize = 64; // 32 frequency bands
  const bands = new Uint8Array(analyzer.frequencyBinCount);
  const draw = (): void => {
    analyzer.getByteFrequencyData(bands); // 0-255 per band: draw bars from it
    requestAnimationFrame(draw);
  };
  draw();
}
```

Like panning, it routes the channel through the Web Audio API, so it measures same-origin,
[preloaded](preloading) or CORS audio (others play but read as silence). It returns `undefined`
when `webAudio` is `'off'` or the browser has no Web Audio.

## iOS

iOS ignores the audio element's volume. AudioQ routes a sound through the Web Audio API there while
its volume is between silent and full, so all of the above works; full-volume audio stays native
so lock-screen and background playback keep working. See
[iOS and Web Audio](configuration#ios-and-web-audio).
