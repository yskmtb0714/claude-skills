# tidy

A rough note becomes a ready X post and a ready LinkedIn post, in your own voice.

I talk to Claude Code in Japanese, and tidy turns the voice note into posts in my English voice. A small script checks every sentence against my writing rules before I see it. No outside AI, no paid tool, nothing gets posted.

## How it works

1. **Once:** paste 5 to 15 of your real posts. tidy saves them to `~/.claude/voice/`, counts your habits (lowercase or not, sentence length, emoji, lists) and writes a `VOICE.md` you can edit.
2. **Every time:** give it a messy note in any language. It writes an X post and a LinkedIn post, runs the check, fixes what fails, and saves both to `~/posts/` as a .md file.
3. **Tune it:** say "that doesn't sound like me" or "shorter". It adds a dated rule to your `VOICE.md` and redoes the draft.

The check catches the habits that make a post read like AI: a long noun phrase before the verb, sentences that start with an -ing word, stock phrases ("delve", "game-changer", "here's the thing"), em dashes, and X lines that run too long.

## Install

In Claude Code:

```
/plugin marketplace add yskmtb0714/claude-skills
/plugin install tidy@yusuke-skills
```

Needs Node 18 or newer for the check script.

## Use

```
/tidy shipped dark mode today, took 3 weeks longer than planned because every chart needed new colors
```

Or paste a rough draft and say "make this a post".

## What it won't do

- Post, schedule or reply. You copy the text.
- Add facts, numbers or stories you didn't give it.
- Read your X or LinkedIn account. You paste your posts once.

The `reply` skill in this repo uses the same voice folder, so you set it up once.

## Licence

MIT.
