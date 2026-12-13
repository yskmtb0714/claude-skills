---
name: reply
description: Draft one short reply or comment in your own voice to someone else's post (X, LinkedIn, Reddit, a forum or an email), plus a one-line meaning of their post in your language. The voice is learned once from your real posts and every sentence is checked by a local script. Use when the user pastes a post or a link and says "reply", "/reply", "what do I say to this", "write a comment", "draft a reply", or pastes someone's message with no instruction. It drafts only; it never posts, sends, likes or DMs.
---

# reply: one short reply in your voice

The goal is one short reply the user would really send, fast. Draft first; don't interview them. No outside AI or paid tool is called by default; the check is a local script (`check.mjs`, Node 18+).

Talk to the user in the language they write to you in. The reply is in the language of the conversation it goes into (the check works for English only; for other languages, skip step 5 and read it against the rules yourself).

## Files

In this skill's folder (the base directory): `VOICE-TEMPLATE.md`, `check.mjs`, `checks.js`.

In the user's voice folder, `~/.claude/voice/` (shared with the `tidy` skill): `VOICE.md` (how they write) and `samples.md` (their real posts, separated by `---`). If it lives elsewhere, add `--voice <folder>` to every `check.mjs` call.

## First run: set up the voice (skip if `~/.claude/voice/VOICE.md` exists)

1. Ask for 5 to 15 of their own posts or replies, the ones that sound most like them. They can paste them or give a file. You can't read their accounts yourself: X and LinkedIn need a login.
2. Write them to `~/.claude/voice/samples.md` word for word, separated by `---`. Keep only the posts themselves: drop headers, comments, dates and like counts.
3. Run `node <base directory>/check.mjs --profile` to count their habits (casing, words per sentence, emoji, hashtags).
4. Copy `VOICE-TEMPLATE.md` to `~/.claude/voice/VOICE.md` and replace each `<!-- -->` comment with what it asks for, from the samples and the profile (keep the one under "My adjustments"). Keep the Rules section unless the samples clearly disagree.
5. Tell them in two or three lines what you saw, then go on with the reply.

If they have no posts yet, use the template's rules as they are and say the voice will sharpen once they add some.

## Steps

1. **Read the post.** Use the pasted text. For a link, fetch it with your web tools; X, LinkedIn and many Reddit pages block fetchers, so if the fetch fails, ask the user to paste the text instead of guessing. Never reply to a post you couldn't read.
2. **Say what it means**, in one line in the user's language, when the post is in another language or its point isn't obvious.
3. **Read** `~/.claude/voice/VOICE.md` (the adjustments at the top first).
4. **Draft one reply** that follows the rules below and the voice file.
5. **Check.** Write `~/posts/<YYYY-MM-DD>_reply-<short-slug>.json` with `{"title": "<a few words naming the post>", "original": "<their post, plus any note from the user>", "input": "<the same in English; copy it if it is already English>", "reply": "...", "reply_subjects": [...]}` (the subject of each sentence, in order, copied exactly; "" for a command). Run `node <base directory>/check.mjs <file> --reply --md`. Fix only what it lists, at most 3 runs. Use `final_reply` from the JSON as the reply.
6. **Show it and stop.** Paste the reply in a code block, ready to copy, with the meaning line under it. Give two versions at most, only when there is a real choice. Never post, send, like or DM: the user copies the text.

## Rules for the reply

- About 150 characters, one to three sentences, one paragraph.
- About **their** one point, not the user's own story, product or numbers.
- Short subject, then the verb (VOICE.md rule 2). Not choppy either: a run of tiny sentences reads like AI, so join two thoughts with but, so or also where they belong together.
- Casing follows the user's posts (VOICE.md). Names keep their capitals.
- Say only what the user knows or did. No guesses about the other person's product, no claims put in their mouth, no invented experiences, and no sweeping words the post doesn't support ("always", "everyone", "never").
- Default to a statement. Ask a question only when it's clearly worth asking, and never twice in a row to the same person.
- Casual beats polished: a friend's quick comment, not a press statement. No stock praise ("great post!", "love this insight").

## Optional: reading X posts

Most X links can't be fetched by built-in tools. If the user has Treg connected (pay per call, from about $0.0005), you can read the post and its replies with it, always with the `X-Treg-Route-Max-Cost` header so no call costs more than the cap, and only after saying the price. Treg: https://go.treg.to/yusuke (affiliate link). Pasting the text works just as well.

## Don'ts

- Don't call any outside AI or "humanizer" to write the reply.
- Don't post, send, schedule, like or DM anything.
- Don't add facts, numbers or experiences the user didn't give.
