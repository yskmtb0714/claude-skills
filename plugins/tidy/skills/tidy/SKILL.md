---
name: tidy
description: Turn a rough note (a voice memo transcript, bullet points or a messy draft, in any language) into a ready X post and a ready LinkedIn post in your own voice, saved to a file and checked sentence by sentence by a local script. The voice is learned once from your real posts. Use when the user says "tidy", "/tidy", "turn this into a post", "make this an X post", "LinkedIn version", "post this note", or pastes a rough post and wants it ready to publish. Also use when they say "that doesn't sound like me" or "make it shorter" about a draft, to tune the saved voice. It drafts only; it never posts, schedules or replies.
---

# tidy: rough note → X and LinkedIn posts in your voice

Claude writes the posts itself, following the user's saved voice. No outside AI or paid tool is called. The check is a local script (`check.mjs`, Node 18+), so it costs nothing.

Talk to the user in the language they write to you in. The posts are in English (the checks are built for English).

## Files

In this skill's folder (the base directory):
- `FORMAT.md`: what an X post and a LinkedIn post look like, and what may or may not be added.
- `VOICE-TEMPLATE.md`: the starting point for the user's voice file.
- `check.mjs` + `checks.js`: the automatic check.

In the user's voice folder, `~/.claude/voice/` (shared with the `reply` skill, so it is set up once; if it lives elsewhere, add `--voice <folder>` to every `check.mjs` call):
- `VOICE.md`: how the user writes, plus their own adjustments.
- `samples.md`: 5 to 15 of the user's real posts, separated by a line of three dashes (`---`).

## First run: set up the voice (skip if `~/.claude/voice/VOICE.md` exists)

1. Ask for 5 to 15 of their own posts (X or LinkedIn, the ones that sound most like them). They can paste them, or give a file or a folder. You can't read their accounts yourself: X and LinkedIn need a login. Don't stop to interview them beyond this one ask.
2. Write them to `~/.claude/voice/samples.md`, word for word, separated by `---`. Keep only the posts themselves: drop headers, comments, dates, like counts and tracking junk.
3. Run `node <base directory>/check.mjs --profile`. It counts their habits: lowercase or sentence case, words per sentence, emoji, hashtags, lines per paragraph.
4. Copy `VOICE-TEMPLATE.md` to `~/.claude/voice/VOICE.md` and replace each `<!-- -->` comment with what it asks for, from the samples and the profile: who is writing (ask nothing; infer it from the posts, and mark guesses), habits as numbers, one to three post shapes as numbered steps, and two to five lines that show the voice. Keep the comment under "My adjustments". Keep the Rules section; change a rule only where the samples clearly disagree with it (e.g. they do use emoji), and say so.
5. Tell the user in three or four lines what you saw (casing, length, shapes) and that they can say "that doesn't sound like me" at any time.

If they have no posts yet, say the voice will be generic until they add some, and go on with the template's rules (the check then uses sentence case).

## Steps

1. **Read** `~/.claude/voice/VOICE.md`, `~/.claude/voice/samples.md` and `FORMAT.md` in full.
2. **Get the input in English.** If the note is in another language (or a mix), first write a faithful English version: every fact, number, name and link, nothing added, the user's sharp lines kept. Translate tightly: a short note stays about as short in English, because the length decides how much the post may build on it. Write every name exactly as the user wrote it (a product written "applanding" stays lowercase). Ask one short question only if a fact is unclear and the post would change with the answer; otherwise go on. Whether the input counts as a short note or a draft (FORMAT.md) is judged on this English version; the script prints which one it counted (`input:` line), and that label decides.
3. **Draft.** Write a JSON file at `~/posts/<YYYY-MM-DD>_<short-slug>.json` (create the folder if needed):
   `{"title": "<short title>", "original": "<the note as given>", "input": "<English input>", "linkedin": "...", "x_lines": ["...", "..."], "linkedin_subjects": [...], "x_subjects": [...]}`
   - The subjects are the grammatical subject of each sentence, in order, copied exactly ("" for a command); for "a but b" give the first clause's subject. The script also reads each sentence itself.
   - A link is the last entry of `x_lines` on its own (not in `x_subjects`) when the X post stays under 280 characters with it; otherwise leave it out of X. On LinkedIn it sits alone on the last line.
   - If the user asked for only X or only LinkedIn, leave the other out.
4. **Check.** Run `node <base directory>/check.mjs <that json file> --md`. It fixes casing, name capitals and X line breaks by itself, lists what still fails, and writes a .md next to the JSON. Fix only the listed points, write the JSON again, run it again. At most 3 runs in all, counting any from step 5. If something still fails, keep the best version and tell the user which check failed.
   - Common fails: an adverb inside the subject ("the headline now says" is 4 words: write "the headline says" or move "now" after the verb); a quoted phrase used as the subject (put the quote after the verb); a sentence that starts with an -ing word.
5. **Read it yourself once.** The subject check is a word check, so read each sentence against VOICE.md rules 2 to 4: a long subject before the verb, a choppy run of tiny sentences, anything the input doesn't say or says more strongly (e.g. dropping an "only"). Fix and run step 4 again if needed. Never edit the .md by hand: change the JSON and run the script, so the file and the check always match.
6. **Show it.** In the chat, paste the X post and the LinkedIn post in full, each in its own code block, then one line in the user's language saying what it says, and the path of the .md file. If your environment can open files for the user, open the .md.
7. **Stop there.** Never post, schedule, like or reply. Posting is the user's job: they copy the text.

## Tuning the voice ("that doesn't sound like me", "shorter", "less formal")

Add one dated line at the top of **My adjustments** in `~/.claude/voice/VOICE.md`, in English, saying the rule plainly (e.g. "2026-12-10: X posts end on a fact, never on advice"). Then redo the last draft with it and show it again. Tell the user in one line what was saved. Never remove an earlier line unless the user says to; if a new one contradicts an old one, mark the old one "(replaced 2026-12-10)".

To add more of their posts later, append them to `samples.md`; the check picks them up on the next run.

## Don'ts

- Don't call any outside AI, "humanizer" or paid tool to draft or rewrite.
- Don't add facts, numbers, names, quotes or experiences the user didn't give.
- Don't copy a sample post's content or a phrase from it.
- Don't post anything anywhere.
