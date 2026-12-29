# BSWS • వాగ్దానం నుంచి క్రీస్తు వరకు

**Server package for a 9:16 Christmas learning feed**  
December 23–24, 2026 · Asia/Kolkata · Telugu first, English alongside

## Start with a Bible chapter

**On the server** use a checkout of this branch. From `quiz/christmas-2026`, run `npm test` and `npm run build` with Node.js 22 or later. Copy the contents of `dist/` to a private folder on your server and run the commands below from that folder. There are no dependencies to install. The build reads the Telugu and World English Bible chapter pages already in this repository. A partial checkout needs the matching `bible/telugu` and `bible/web` folders for the build. The exported folder bundles its readings and can run independently.

**On a phone or laptop** open the generated BSWS-Chapter-Quiz.html in a browser for self-paced practice. The first visit starts with Matthew 1. Read its 25 verses in Telugu and English, then start all 48 questions. Change chapters using the selector, or return to All chapters for the original topical journey. A participant who previously started a chapter can resume from their first unmastered question or start over. Answering a question correctly once marks it as learned. No account is required.

### Choose one broadcast mode in /host

| Control | What viewers see |
|---|---|
| Start this chapter | Selected chapter, every distinct prompt in verse order, recall and recap, then the closing screen |
| Continuous from here | Same sequence through the remaining books in Bible order, starting immediately. This can run overnight. It ends at the end of the list or the December 24 cutoff, whichever comes first. |
| **Arm chapter schedule** | Recommended for the two afternoons. Eleven chapters with 347 questions, 22 adaptive recalls and short group discussions. The schedule follows wall time and ignores the selector. |
| Arm both afternoons in Original journey | Earlier 168-question thematic schedule. Use only if you want that version. |

The scheduled chapter show runs on **December 23 and 24, 2026 from 2:00 to 4:30 pm IST**. Arming mid-session joins the current frame. Use Start this chapter for a fresh reading. Standby cancels any active playback. All automatic chapter modes switch to the closing screen by 4:30 pm IST on December 24. This does not shut down the encoder. The existing manual journey and offline practice remain usable. Keep the server clock synchronized. A restart retains the start time and selected mode. Per-question counts and in-memory recall history reset on restart.

| Dec 23 IST | Chapter | Questions | Dec 24 IST | Chapter | Questions |
|---|---|---:|---|---|---:|
| 14:00:00 | Genesis 3 | 5 | 14:00:00 | Luke 1 | 103 |
| 14:09:41 | Isaiah 7 | 15 | 15:28:29 | Luke 2 | 72 |
| 14:25:23 | Isaiah 9 | 13 | | | |
| 14:39:26 | Isaiah 11 | 14 | | | |
| 14:52:48 | Isaiah 53 | 9 | | | |
| 15:02:43 | Micah 5 | 12 | | | |
| 15:14:29 | Malachi 4 | 4 | | | |
| 15:19:52 | Matthew 1 | 48 | | | |
| 15:53:21 | Matthew 2 | 52 | | | |

Use **Chapter-Host-TE.md** in the exported folder for the timed Telugu presenter script. The full index is BSWS-Chapter-Index.csv. The separate files Host-Script-TE.md, Run-of-show.md and Verse-Coverage.csv describe the original thematic program.

Each verse appears for 9–25 seconds, followed by the chapter’s quiz. Each question stays up for about 34–42 seconds including its reveal on the two-afternoon schedule. In continuous and single modes it lasts 48 seconds. At every ten-question boundary before another question there is a 16-second discussion. For example, invite a viewer to explain the difference between the visitors in Matthew and the shepherds in Luke. At the end of each chapter, revisit up to two items with the lowest proportion of correct responses. When there is no participation, use verse order. Finish with a 35-second retelling. Set a low-latency stream and direct participants to /live when chat is delayed.

### Question sources and scope

- 168 original journey cards, 84 additional questions in public/extra.json and Additional-84.csv, 72 connections and 149 past show questions. The new questions have references covering a verse or an adjacent pair, three choices and explanations in Telugu and English.
- The chapter reader groups cards by their first cited chapter. Within a chapter it merges exact English prompt repeats, keeping the first version. A comparison covering all four Gospels stays in Connections. The result is **434 prompts across 42 chapters** from 473 source cards. Some questions deliberately approach a fact from different angles. Selected chapters have only a few Christmas-related questions. Other chapters contain every verse in the question map, including Matthew 1–2, Luke 1–2, John 1, Isaiah 7, 9, 11 and 53, Micah 5 and Malachi 4. The passages outside the birth narratives include context, ministry and later Christian applications.
- The reader keeps the repository’s original verse numbers. Where Acts 8:37 has no WEB text, it labels the omission instead of renumbering verses. Check local translation and spelling conventions before airing. Historical questions may have four or five choices. Only letters or numbers matching the displayed options are accepted.
- The quiz code has no channel credentials and no connection to the prize ledger. Use a separate learning video and a human moderator. Review the code and rehearsal procedure below before a real stream.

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

## Full day, 9 am to 9 pm

**Arm full day** in /host (or `stream.mjs`, which arms it) runs December 23 or 24, 2026 by the clock:

| IST | On screen |
|---|---|
| 9:00–13:00 | Four teaching hours, five short verses each |
| 13:00–14:00 | Quiet hour: the morning's 20 verses as turning cards |
| 14:00–16:30 | That date's chapter quiz |
| 16:30–18:30 | Two more teaching hours |
| 18:30–20:00 | Recall of all 30 verses and 48 questions no afternoon uses |
| 20:00–21:00 | Finale: all 30 cards, then twelve verses typed from memory |

A teaching hour gives each verse six minutes: read, word order (blank words stand below, numbered; viewers type the order, such as 321), flip card, words vanish, missing word, type it, names. Then the five cards both ways, last hour's five, this hour's five typed again, names, the channel's song and a card that invites people to put the phone down.

**Verses.** Edit make-verses.py and run it. It checks every line against the Bible pages and writes public/memory.json. Four cards change only their last syllables, because the Bible joins them to "he said". They are listed under `ends`.

**Typed verses.** yt-comments.mjs reads the public live chat and sends each comment to /api/chat with the time it was typed. memory.mjs compares consonants only, so Telugu script, Telugu in English letters and small spelling mistakes all work. A score of 0.8 with the key word in its place passes, and 0.6 counts as almost. A verse split over several comments is accepted. English is judged against the World English Bible wording, so other translations often fail. The clock on screen ends 12 seconds early because viewers see the picture late. A pass shows that the verse was typed, not that nobody looked at a Bible.

**Christmas score.** Kept in christmas-scores.json, apart from the quiz's monthly scores. Nothing is ever taken away.

| Right answer | Points |
|---|---|
| Word order | 10, or 5 after a wrong try |
| Missing word | 10 |
| Quiz question | 10 |
| Verse typed from memory | 30 |
| Same verse typed again 45 minutes later | 30 more |

Each verse and question pays once. Equal scores rank by who got there first. Viewers type `!score` to see theirs. "Hide this name for good" in /host removes a name.

**Fair play.** The first letter counts. An answer typed in time counts even if it arrives late (up to 12 seconds after the clock). One typed in the first 4 seconds does not, because viewers have not seen the card yet. A name or comment the word filter blocks is ignored and taken off every screen.

**Before going live.** `node check.mjs` lists everything the day needs and ends with READY or NOT READY. Put the live's video ID in ~/.config/bsws/studio-live-id first.

**Verses shown together.** The BSI Telugu Bible orders some sentences differently from the English. The passages listed under `together` in reading.mjs appear as one, so both languages say the same thing. The Bible text is not changed. Only the eleven scheduled chapters were reviewed. In Luke 1:68–79 a phrase can still fall in the neighbouring group.

**Music.** make-music.py builds one 12-hour sound track that follows the timetable: calm instrumentals, with the song only in its breaks. Build it again if the timetable changes.

**Stream.** `node stream.mjs --until 2026-12-24T20:57` runs the studio, comments, screen, music and YouTube output together, and restarts a part that fails. It does not start while another stream is sending. Add `--out test.mkv` for a private rehearsal. It ends at 20:57 to keep the recording under 12 hours.

## Rehearse and run the original thematic mode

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

The example assumes both services are on the same server. For a separate listener supply base as the HTTPS origin of the learning room. A standalone letter A–E or digit 1–5 matching the displayed options is accepted only for an open round. The bridge ignores wrong-video messages, duplicates and stale events. It accepts !hi to request a welcome. Only the operator can approve a display name for 12 seconds. The queue expires in five minutes. Simple handles only, 1–26 letters, combining marks, digits, dot, underscore or hyphen, with an optional @. For unsuitable or unsupported handles, greet the group or use an approved short name. No raw chat is spoken or put on screen. Joining silently cannot trigger a greeting. Use a human voice for the included script.

## Boundaries and recovery

- One instance only. Manual phase and schedule selection persist in journey-state.json, configurable with STATE_FILE. Vote totals, welcome queue and transient IDs stay in memory and reset on restart. A viewer’s progress stays in the same browser on the same origin. No cross-device account sync. Chat-only answers count toward the room total, not personal completion.
- This is open study material. Answers are downloadable. Browser IDs can be reset. Responses across chat and web are not deduplicated against one another. Never use these totals for prizes or formal attendance. No prize API, score writes, analytics or external AI calls are included.
- The optional practice set adapts 149 public bsws-xm questions from December 18–22 in [BSWS shows](https://github.com/cybercam/bswsapp/tree/main/quiz/data/shows). Only question content was retained. Some answer options were simplified. Check translation-specific wording in the archive before reusing it publicly. The 72 connections cards revisit some main questions in context. These sets intentionally overlap.
- Main cards are study paraphrases, with a primary passage and a separate teaching note that may draw on other texts. Review against your congregation’s Telugu Bible before broadcast. References use common English Protestant versification. The mapped chapters are complete within the published scope. Other passages are selections.
- Test with node test.mjs. If the listener fails, continue at /live. If the server fails, read the presenter script over your usual backup scene. If a question is disputed, stop automatic playback, read the passage together, skip it and continue manually. Restore the original stream scene to roll back.
