# Claude Code skills, free

Skills I use every day, cleaned up so they work on your machine too. I don't write code. I run these from Claude Code, mostly by talking to it.

| Skill | What it does | Status |
|---|---|---|
| [research](plugins/research) | Research before you build. One recommendation with sources, and a test that would prove it wrong. | Out now |
| [tidy](plugins/tidy) | A rough note becomes an X post and a LinkedIn post in your voice, with a script that checks every sentence against your rules. | Out now |
| [reply](plugins/reply) | A short reply in your voice to any post, plus a one-line meaning in your language. | Out now |
| [post-image](plugins/post-image) | The picture for a post. Claude draws it as a web page, renders it, looks at it and fixes it until it is good. Free, local, no image model. | Out now |

Install all four at once:

```
/plugin marketplace add yskmtb0714/claude-skills
/plugin install research@yusuke-skills
/plugin install tidy@yusuke-skills
/plugin install reply@yusuke-skills
/plugin install post-image@yusuke-skills
```

tidy and reply share one voice folder (`~/.claude/voice/`), learned once from your real posts. Details in each folder's README.

Follow [@yusukelp](https://x.com/yusukelp) for the next one.

## research

Ask a build-or-buy question. Claude splits it into 3 to 6 areas, sends one researcher agent per area at the same time, then sends one more agent to try to break every claim the answer rests on. You get one file:

- **Go with this** (one pick)
- **Why it works**, citing only evidence someone other than the seller measured
- **What to reuse, what to copy as an idea, what not to touch** (licences checked in the LICENSE file)
- **Shortest path and cost**
- **What would prove it wrong**
- **What was dropped, and what nobody could find out**

A real run: I asked what my personal site should hold, and whether free web tools belong on it. Four researchers and one checker came back with "two pages; free Claude skills, yes; free web tools, skip them". 15 claims were re-checked and none broke. That run used a paid data tool for X posts and cost $0.003. Without one, it's free.

### Install

In Claude Code:

```
/plugin marketplace add yskmtb0714/claude-skills
/plugin install research@yusuke-skills
```

Or copy the folder by hand:

```
git clone --depth 1 https://github.com/yskmtb0714/claude-skills /tmp/yusuke-skills
cp -r /tmp/yusuke-skills/plugins/research/skills/research ~/.claude/skills/
```

### Use

```
/research should I build my own analytics or use an existing tool?
```

Or just say "research this before I build it".

### What it costs

- Free by default. It uses Claude Code's built-in web search and fetch, plus the GitHub CLI if you have it.
- Paid data tools are used only if you connected them, only up to a cap, and only after you say yes. The cap starts at $0.
- A run takes several agents, so it uses more of your Claude usage than a normal question.

### What it won't do

- Build anything.
- Run or install code it finds.
- Count a seller's own claims, stars or hype as proof.
- See screens behind a login, or private revenue.

## Licence

MIT. Use it, change it, share it.
