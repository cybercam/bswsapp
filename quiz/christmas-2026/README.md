# BSWS • వాగ్దానం నుంచి క్రీస్తు వరకు

**Server package for a 9:16 Christmas learning feed**  
December 23–24, 2026 · Asia/Kolkata · Telugu first, English alongside

## Start on your existing server

Use Node.js 22 or newer, one process, a writable working directory and an HTTPS subdomain dedicated to learning. No npm packages or database are required. From the extracted directory run the following.

```bash
node test.mjs
export HOST_TOKEN="$(node -p 'crypto.randomUUID()')"
export CHAT_TOKEN="$(node -p 'crypto.randomUUID()')"
node server.mjs
```

For ongoing use, generate the two random values once and store them separately in your service manager's secret settings. The command above creates temporary values in the shell. The operator must have the HOST_TOKEN available to enter in the console. Keep both tokens out of URLs, client code, stream captures and chat. Omit CHAT_TOKEN to disable the chat adapter. Use a process supervisor for restarts. Default bind is 127.0.0.1 on port 8787. Set PORT or BIND only if needed. Example Caddy block after pointing a new subdomain at your server, replacing the example domain.

```
learn.example.org {
    reverse_proxy 127.0.0.1:8787
}
```

Serve through the app at the origin root. Do not serve the extracted folder as a static directory. Forward Authorization and disable API caching. Apply per-client request limits at the proxy, particularly on POST routes. Test on a separate unlisted stream before going public.

| Route | Intended use |
|---|---|
| /host | Private controls after operator token entry. Keep off air. |
| /stage | Capture as a 1080 × 1920 browser source at 30 fps. Install Noto Sans Telugu on the renderer. |
| /live | Share with participants. Tap A, B or C and stay for the reveal. |
| / | Independent practice with progress, retry and chapter completion. |

Use a dedicated portrait scene on the existing cloud encoder. The opaque stage fills the frame. Leave the existing host microphone and audio mixer active. Hide the regular prize graphics. A browser page does not encode audio or publish RTMP. If your encoder only accepts video, render the browser source in a compatible cloud compositor first. Verify the outgoing picture is portrait on a phone, including the right-side controls and lower captions. Vertical format alone does not guarantee distribution in a platform feed.

## Rehearse and run

1. Keep the cash quiz listener off the learning broadcast. Create a separate video ID or route the event before any prize scoring. Supplying zero points inside a cash game is insufficient. Never write to the monthly files or published show logs.
2. Unlock /host. Pick a question, use Introduce, then Open selected. Answer from a second browser at /live, check that totals change, reveal, then check the answer and reference on /stage. Next question opens immediately. At a chapter boundary use Chapter recap before opening the next one. Standby ends the current round.
3. For scheduled mode choose **Arm both afternoons**. It follows wall time, so arming late joins the current question. For manual pacing use Open selected instead. Standby, Introduce, Open selected, Next question, Chapter recap and End show all exit scheduled mode. Re-arm to rejoin wall time. Greetings do not interrupt it.
4. Automatic playback runs only 14:00–16:30 IST on December 23 and 24, 2026. Before day one it waits, overnight it invites viewers back and after the final recap it shows Christmas wishes. Manual mode has no time cutoff. Set a corresponding stop on the encoder. Verify the prize listener is restored only for the next authorized cash show.
5. In a slow stream, use manual timing. Measure how long a test letter from a phone takes to appear, then allow the measured delay plus 20 seconds to think. The website is faster than delayed video. Encourage one response channel per person.

## Optional YouTube chat input

The two linked repositories expose a leaderboard and historical show data. This package supplies an adapter for your existing chat listener. It does not log into YouTube or listen by itself. Wire it into your actual event handler on the server, passing the original publish timestamp as an ISO string, the unique message ID, the video ID and the author’s stable channel ID. Use your listener’s verified event fields. Do not expose CHAT_TOKEN to web clients.

```js
import {learningBridge} from './chat-adapter.mjs'
const forward = learningBridge({videoId: process.env.LEARNING_VIDEO_ID})
// Inside the existing message handler, before any scoring or save:
if (message.videoId === process.env.LEARNING_VIDEO_ID) {
  await forward({
    videoId: message.videoId, id: message.id,
    channelId: message.authorChannelId, displayName: message.displayName,
    publishedAt: message.publishedAt, text: message.text
  }).catch(() => console.warn('Learning message skipped'))
  return
}
```

The example assumes both services are on the same server. For a separate listener supply base as the HTTPS origin of the learning room. A standalone letter A–C or digit 1–3 is accepted only for an open round. The bridge ignores wrong-video messages, duplicates and stale events. It accepts !hi to request a welcome. Only the operator can approve a display name for 12 seconds. The queue expires in five minutes. Simple handles only, 1–26 letters, combining marks, digits, dot, underscore or hyphen, with an optional @. For unsuitable or unsupported handles, greet the group or use an approved short name. No raw chat is spoken or put on screen. Joining silently cannot trigger a greeting. Use a human voice for the included script.

## Boundaries and recovery

- One instance only. Manual phase and schedule selection persist in journey-state.json, configurable with STATE_FILE. Vote totals, welcome queue and transient IDs stay in memory and reset on restart. A viewer’s progress stays in the same browser on the same origin. No cross-device account sync. Chat-only answers count toward the room total, not personal completion.
- This is open study material. Answers are downloadable. Browser IDs can be reset. Responses across chat and web are not deduplicated against one another. Never use these totals for prizes or formal attendance. No prize API, score writes, analytics or external AI calls are included.
- The optional practice set adapts 149 public bsws-xm questions from December 18–22 in [BSWS shows](https://github.com/cybercam/bswsapp/tree/main/quiz/data/shows). Only question content was retained. Some answer options were simplified. Check translation-specific wording in the archive before reusing it publicly. The 72 connections cards revisit some main questions in context. These sets intentionally overlap.
- Main cards are study paraphrases, with a primary passage and a separate teaching note that may draw on other texts. Review against your congregation’s Telugu Bible before broadcast. References use common English Protestant versification. The mapped chapters are complete within the published scope. Other passages are selections.
- Test with node test.mjs. If the listener fails, continue at /live. If the server fails, read the presenter script over your usual backup scene. If a question is disputed, stop automatic playback, read the passage together, skip it and continue manually. Restore the original stream scene to roll back.
