---
sidebar_position: 11
title: Lock Screen and Media Keys
description: Show the current item on lock screens and control the queue from media keys
---

# Lock Screen and Media Keys

```ts signature
connectMediaSession(options?: MediaSessionOptions): Unsubscribe
```

Shows a queue's current item on the lock screen, in media notifications and in the browser's
media hub, using the Media Session API, and wires up their play, pause, stop, next, previous and
seek buttons. It returns a function that disconnects again. Where the API is not available it does
nothing.

```ts
const disconnect = connectMediaSession({ channel: 0, seekOffsetMs: 15000 });

await queueAudio("/episodes/42.mp3", 0, {
  metadata: {
    album: "Season 2",
    artist: "My Podcast",
    artwork: [{ sizes: "512x512", src: "/art/42.png", type: "image/png" }],
    title: "Episode 42",
  },
});

disconnect(); // when the player goes away
```

| Option         | Default       | Description                                                                                |
| -------------- | ------------- | ------------------------------------------------------------------------------------------ |
| `channel`      | `0`           | The connected channel: shown first, and the one seek, next, previous and stop act on.     |
| `queue`        | default queue | A queue made with `createAudioQueue()`.                                                    |
| `seekOffsetMs` | `10000`       | Skip length for the back/forward buttons when the OS gives none.                           |

A `channel` the queue does not have (negative, fractional, or `maxChannels` and above) throws a
`RangeError` where the browser has the Media Session API. Elsewhere connecting does nothing and
nothing is checked, so the same code runs on a server.

## What the buttons do

The operating system shows one set of controls for all of a page's audio, so the controls act on
the whole queue (on iOS, music on another channel would otherwise keep playing after pause).

- **Pause** pauses every channel, including one that is waiting between two items or whose
  resume has not started yet.
- **Play** resumes the channels the controls paused, and the channels the browser or operating
  system paused (a phone call, unplugged headphones) or whose resume never started. Channels your
  app paused stay paused. When there is no such channel at all, play resumes the connected
  channel, whoever paused it; that also starts an item there that is still waiting for a user
  gesture.
- **Stop** clears the connected channel's queue and pauses the other channels, as pause does
  (play resumes them).
- **Next** skips to the next item on the connected channel. With repeat mode `'all'` the skipped
  item goes to the end of the queue.
- **Previous** goes back to the start of the connected channel's item; for a
  [segment](sprites-and-cues#segments), to the segment's own start.
- **Seek backward, seek forward and scrubbing** move within the connected channel's item, and stay
  inside a segment.

## What is shown

- **Title, artist, album and artwork** come from the item's `metadata`; the file name is the
  fallback title. An item whose artwork address the browser rejects is shown without artwork.
- **The item shown** is the connected channel's while that channel plays. Otherwise it is the
  item of a channel that plays (the lowest-numbered one), otherwise the connected channel's paused
  item, otherwise the item of a channel that play would resume.
- **The position** is shown for an item with a known length. It is taken off for a live stream,
  when no item is shown, and on disconnect.
- The controls are brought up to date when you connect and whenever a queue changes or an item
  starts, pauses, resumes, reports progress or completes. A first item is therefore shown as soon
  as it is queued, also while it is still loading or waiting for a user gesture.

The state shown is one of three:

| State       | When                                                                                    |
| ----------- | --------------------------------------------------------------------------------------- |
| `"playing"` | Any channel plays: it has an item and is not paused. That includes a channel that is loading, waiting for a user gesture, waiting between two items or resuming. |
| `"paused"`  | An item is shown and nothing plays.                                                     |
| `"none"`    | No item is shown: every channel is empty, or the connected channel is empty and your app paused the others itself. |

## One connection per page

A page has one media session, so one connection is live at a time. Connecting again, for another
channel or another queue, replaces the earlier connection, and the earlier connection's disconnect
function then does nothing. Disconnecting clears the title, the state and the position.

The connection keeps following the queue through `destroyAllChannels()` and `destroyChannel()`;
call the returned function to disconnect.

## iOS limits

With everything paused, iOS freezes the page within seconds once the screen goes dark, so a play
press on the lock screen reaches the page only when the phone is unlocked, and the lock screen may
switch to another app meanwhile. Every web page has this limit.

iOS can also drop a play made as the page wakes. AudioQ plays such a resume again once the page is
visible, and a channel whose resume never started is one the play button resumes (see
[A resume that does not start](pause-resume#a-resume-that-does-not-start)).

`connectMediaSession` is a separate function, so apps that do not use it do not ship it.
