---
name: research
description: Research a question properly before building anything. Parallel researcher agents map what already exists (open source, Claude skills and MCP servers, paid products, real users, failures), a second pass tries to break every claim, and you get one recommendation with sources and a test that would prove it wrong. Use when the user says "research", "/research", "is there already something for", "what exists for", "before I build", "should I build or buy", or asks for a full teardown of a market or tool. Not for questions one page can answer. It never builds anything.
---

# Research before you build

The goal is one decision the user can act on, backed by things that already exist and have a track record. Not a list of ideas, not a summary of search results.

## Steps

1. **Check what is already known.** Read what the user points to (CLAUDE.md, project notes, earlier files in `research/`). Write down what is already settled so nobody researches it again. If there is nothing, say so in one line and move on.

2. **Make the question one sentence.** Say what decision it serves, then "done when we know ___". If the request is vague, pick the most useful reading and say which one you picked. Don't stop to interview the user.

3. **Tools and budget.**
   - The default is free: the built-in web search and fetch tools, plus `gh` if it is installed (code, stars, licences, issues).
   - If the user has paid data tools connected (an MCP server or CLI for search, scraping or social data), researchers may use them only within a cap. The default cap is $0. If a paid call would clearly help, give the estimate and ask first.
   - Tell the user the plan in one line: areas, tools, cap.

4. **Split the work into 3 to 6 areas that don't overlap.** For a narrow question, or when the user asks for a quick pass, use 2. Defaults, adjust to the question:
   1. Open source
   2. Ready-made parts: Claude skills, MCP servers, templates, n8n or Zapier recipes, browser extensions
   3. Paid products, taken apart (flow, pricing, what they promise)
   4. Proof: who uses it, money, failures, shutdowns
   5. How it should work: methods, data, research

   One area = one researcher.

5. **Run the researchers in parallel.** Use the Agent tool with one agent per area, all in the same message. Any agent type that can search the web works (general-purpose is fine; a faster model is fine). If you can't start agents, do each area yourself, one after another. Each brief contains:
   - "First read `researcher.md` in this skill's folder and follow it." Give the full path: this skill's base directory plus `/researcher.md`.
   - the question
   - the area
   - what is already settled (to skip)
   - the budget cap
   - the output file: `research/<short-slug>/0N-<area>.md`
   - the language: the one the user writes in, for every file

   Don't hand them your hypothesis. They find what exists; you judge later.

6. **Verify.** From the area files, pull only the 10 to 20 claims the recommendation rests on: every claim that would change the pick if it were wrong, and every number and licence you plan to quote. Give them to one more agent with "mode=verify", the same `researcher.md` and the output file `research/<short-slug>/0N-verify.md`. Drop every claim that comes back wrong or unopenable. Mark weak ones as weak, and don't let a weak claim carry the pick on its own.

7. **Write the verdict** to `research/<short-slug>/verdict.md`, in the language the user writes in. Page one is a single recommendation:
   - **Go with this** (one pick only)
   - **Why it works** (only A and B evidence, see researcher.md)
   - **Use as is / copy the idea / don't copy** (with licences)
   - **Shortest path and cost**
   - **What would prove this wrong** (a concrete signal and a date)
   - **Options dropped, and why**
   - **What we couldn't find out**

   If the evidence is thin, never say "definitely". Name the missing evidence and the cheapest way to get it.

8. **Report.** In chat give the pick, the two strongest reasons, the cost ("paid calls: $X" from the `spend.tsv` files, $0 if none, plus how many agents ran), and the path to the verdict file. Open the file if your environment can.

## What research can't get you

- Screens behind a login. Use public demos, help-centre images and videos, or ask the user to sign up for a trial and show you.
- Private revenue or churn. Only public numbers count, with a date and a link.
- How it works in your own setup. Research narrows the options; a small test decides.

## Optional: social data

The built-in tools can't read much of X, Reddit threads at scale, LinkedIn, or pages that block fetchers. If the user has Treg connected (pay per call, from about $0.0005), researchers can use it for those, always with the `X-Treg-Route-Max-Cost` header so no call costs more than the cap. Treg: https://go.treg.to/yusuke (affiliate link). Everything above works without it.
