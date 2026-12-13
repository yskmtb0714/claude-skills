# Post shapes for X and LinkedIn

The voice comes from your VOICE.md; this file only says what each platform's post looks like. `check.mjs` checks most of it automatically.

## What to keep from the input

- **A draft** (a full text): keep its facts, numbers, names and links. Cut, reorder and tighten. Add no new claim. LinkedIn keeps all its points; X keeps one.
- **A short note** (under about 160 characters, 1 or 2 sentences): build it into a full post with the angle the note implies. Keep every fact exactly. Fill the rest only with the writer's opinion, a guess marked as one ("my guess is"), plain advice to the reader, or one real question. A guess is about the lesson, never about the facts of the story (not who the people were, why they did it or what they thought).
- Never change what a fact says. Keep which things made a difference and which didn't. Keep the input's framing: if it says "the mistake is X", or "only on mobile", or "while", the post says so too; an automated check stays automated, a sequence isn't invented ("then").
- Keep a change as a change: "went from 3 to 11" or "11, up from 3", never "3 to 11" or "3-11" (that reads as a range).
- Keep the writer's own sharp lines word for word (fix typos and grammar only).
- Write every name the way the input writes it: "applanding" stays lowercase, "Riff" keeps its capital.
- Never make up something that happened: how a thing was done or tested, how often, with whom, what an old version said, what customers said, how people reacted. No made-up statistics, quotes or names.
  - Input: "cut our demo to 10 minutes, bookings went from 4 to 9 a week". Bad: "the old demo was a tour of settings nobody asked about." Good: "my guess is people only need to see the one thing they came for."
- Don't add words that narrow a number. If the input says "top quarter", don't write "top quarter of engagement".

## Sentence shape (checked by check.mjs)

- Subject of 1 to 3 words, then the verb. Two short things joined by "and" are fine ("dark mode and a faster load changed nothing"). Keep the input's plain sentence when it already works, and never swap a clear subject for "they" or "that".
- A command stays a command: "save this", never "you save this".
- Never start a sentence with an -ing word. Bad: "building in public taught me a lot". Good: "i learned a lot building in public."
- The same three words never appear twice in one post.

## LinkedIn

- The first paragraph is the point (the result, the number or the claim) in under 200 characters, so it shows before LinkedIn's "…more".
- Then follow a post shape from VOICE.md ("My post shapes"). Paragraphs are one or two sentences with a blank line between them; 3 parallel things become a "- " list under a short lead-in that ends in a colon.
- A post about someone else's result can end with one question to the reader before the link.
- Length: a draft over 300 characters gives 300 to 400 characters. A short note gives 180 to 320. A short draft gives a post about as long as the draft: never pad it with a new opinion, reason or summary.
- End with the takeaway or one real question. No engagement bait ("comment YES", "agree?").
- No bold letters or other unicode styling.
- A link goes alone on the last line.

## X (its own post, not a shorter LinkedIn post)

- Pick the ONE thing people would repeat, save or argue with: one result, one contrast or one claim. Leave the other points out. You may drop a point, but never change one.
- 3 to 6 lines, one sentence and one thought per line, a blank line between lines (check.mjs lays this out from `x_lines`).
- Line 1: aim for 55 characters (the check fails over 70). The result, the number or the claim, and it makes sense on its own. A full sentence with a verb. No question, no background first. If the writer did it, start with "i", "we" or "my"; if someone else did, "<name> says …" works well.
- Next lines: the proof, then what the writer did or thinks. 25 to 70 characters each, about the same length. Every line adds something new. A change ("from 38% to 61%") stays in one line; if a before and after in quotes is too long for one line, keep only the new wording ("the headline became \"…\"") and never carry it over to a line starting with "to".
- 3 or 4 things that form a list go in ONE entry with \n between them, a few words each.
- Last line: the writer's take or advice from the input. If a draft has none, end on its strongest fact. If the input is a short note, end on one guess ("my guess is …") or one plain piece of advice. A question only if the writer really asks it.
- 120 to 250 characters in total. One post, no thread, no hashtags. A link goes alone on the last line.
  - Input: "our demo call was 40 minutes and covered every setting. we cut it to 10 and bookings went from 4 to 9 a week. we also changed the colors, and that did nothing. 10 minutes is plenty for a first call."
  - Good x_lines: ["we cut our demo from 40 minutes to 10", "bookings went from 4 a week to 9", "the old call covered every setting", "10 minutes is plenty for a first call"]
  - Copy how this is built, never its wording.

## Reply or comment (X, LinkedIn, Reddit)

- About 150 characters, 1 to 3 sentences, one paragraph. About the other person's one point, not the writer's own story or numbers.
- Default to a statement. A question only when it is clearly worth asking.
- Run `check.mjs --reply` with {"input", "reply", "reply_subjects"}.
