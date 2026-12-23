---
sidebar_position: 11
title: Lock Screen and Media Keys
description: Show the current item on lock screens and control it from media keys
---

# Lock Screen and Media Keys

```ts signature
connectMediaSession(options?: MediaSessionOptions): Unsubscribe
```

Shows a channel's current item on the lock screen, in media notifications and in the browser's
media hub, using the Media Session API, and wires up their buttons. It returns a function that
disconnects again. Where the API is not available it does nothing.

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

| Option         | Default       | Description                                                      |
| -------------- | ------------- | ---------------------------------------------------------------- |
| `channel`      | `0`           | Channel shown, and the one seek, next, previous and stop act on. |
| `queue`        | default queue | A queue made with `createAudioQueue()`.                          |
| `seekOffsetMs` | `10000`       | Skip length for the back/forward buttons when the OS gives none. |

## What it does

- **Metadata**: title, artist, album and artwork from the item's `metadata` (the file name is the
  fallback title).
- **State**: "playing" while any channel plays, otherwise "paused"; the position bar follows the
  channel.
- **Play and pause act on every channel.** The operating system shows one set of controls for all
  of a page's audio (on iOS, music on another channel would otherwise keep playing after pause).
  Pause pauses every playing channel; play resumes the channels pause paused, and leaves paused
  the ones your app paused. When the controls paused nothing, play resumes the connected channel.
- **Stop** clears the connected channel's queue and pauses the other channels (play resumes
  them).
- **Next** skips to the next item, **previous** goes back to the start, and seek backward/forward
  and scrubbing move within the item, all on the connected channel.
- While the connected channel is empty, the item of a channel that is still playing is shown (its
  title, artwork and position); when nothing has an item, the title and artwork are cleared.
- **iOS limits:** with everything paused, iOS freezes the page within seconds once the screen
  goes dark, so a play press on the lock screen reaches the page only when the phone is unlocked,
  and the lock screen may switch to another app meanwhile. Every web page has this limit.
- It keeps following the queue through `destroyAllChannels()` and `destroyChannel()`; call the
  returned function to disconnect.

`connectMediaSession` is a separate function, so apps that do not use it do not ship it.
