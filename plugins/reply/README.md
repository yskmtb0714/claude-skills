# reply

One short reply in your own voice to someone else's post, plus a one-line meaning of their post in your language.

I paste a post I want to answer, and I get one reply I'd actually send, about their point and not my own story. A small script checks every sentence before I see it. Nothing gets posted.

## How it works

1. **Once:** paste 5 to 15 of your real posts or replies. They go to `~/.claude/voice/` (shared with the `tidy` skill) and become a `VOICE.md` you can edit.
2. **Every time:** paste a post or a link. You get the meaning in one line, then one reply of about 150 characters, checked and ready to copy.

Rules it follows: about their one point, a short subject before the verb, statements over questions, nothing you didn't say or do, casual over polished.

## Install

In Claude Code:

```
/plugin marketplace add yskmtb0714/claude-skills
/plugin install reply@yusuke-skills
```

Needs Node 18 or newer for the check script.

## Use

```
/reply "We just shipped dark mode. Took 3 weeks longer than planned because every chart needed new colors."
```

Most X and LinkedIn links can't be read by Claude Code's built-in tools, so pasting the text is the reliable way.

## What it won't do

- Post, send, like or DM anything.
- Guess about the other person's product or invent your experiences.

## Licence

MIT.
