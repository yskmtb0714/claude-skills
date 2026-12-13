---
name: post-image
description: Make the picture for an X or LinkedIn post (a data card, a number made visible, a diagram) by writing a small HTML page, rendering it to a PNG, opening the PNG, finding what is wrong, fixing it and looking again, until it is good. Use when someone asks for a post image, a card, a chart for a post, "make this look designed", or says an image looks cheap or generic. Free and local: no image model, no paid call. Never posts anything.
---

# post-image: render, look, fix, look again

A picture made in one shot looks generic: a title and three table rows, never looked at. The fix is not a better prompt.
It is the loop: write the picture as a small web page, render it, open the render, say what is wrong, fix it, look again.
The page is thrown away. Only the PNG is posted.

`$SKILL_DIR` below means the folder this SKILL.md is in (Claude Code shows it as the skill's base directory).

## Method (do all of it, in order)

1. **One claim, one number.** Take the post's hook number from what the user told you or from their data. Never invent or round it.
   Every other number in the picture must also appear in the post text.
2. **Find the picture of the number.** Ask: what is 1 unit? One email = one envelope, one post = one square, one day = one tick.
   Draw the real count so the viewer can count it. Pick one: unit mosaic, before/after pair, receipt or report card,
   timeline strip, annotated screenshot. If it would still make sense as a table, it is not done.
3. **Compose on 1080x1350 (4:5)**, which fits X and LinkedIn. A structure that works (see `assets/examples/sample-mosaic.html`):
   a hero numeral at 400px or more, top left; a small key top right; one plain sentence under the hero; the unit mosaic in a dark panel;
   at most one handwritten red annotation with an arrow; the user's handle and a one-line note at the bottom.
   Another size is fine: pass `--w` and `--h`, and set the same size on `html, body` in your page.
4. **Write the HTML.** Start from `assets/base.css`:
   `<link rel="stylesheet" href="{{SKILL_DIR}}/assets/base.css">` (render.py swaps in the real path).
   Fonts that ship with it: Geist Bold for numerals, Geist Mono for facts, Instrument Serif italic for a voice line,
   Permanent Marker or Caveat for the annotation. Colour: ink on paper plus at most 3 accents.
   Real brands get their real logo (the brand's own SVG), never a drawn imitation. If you do not have the logo, leave it out.
5. **Render and LOOK.** `python3 "$SKILL_DIR/scripts/render.py" page.html out.png --preview`, then open `out.preview.png`
   with the Read tool. This step is the product. Do it at least 3 times, usually 5 to 9.
   Before each edit, write the defects you see as a list.
6. **Defect checklist** (every item, every time):
   text that overlaps or touches; anything cut off at an edge; an arrow touching text; text under 20px; low contrast;
   an empty band over ~100px that looks like a mistake; left edges and baselines that do not line up;
   the hero is not clearly the biggest thing; a number in the picture that differs from the post text;
   a drawn count that differs from the real count; spelling; the handle is missing;
   names, faces or other personal details of people who did not agree to be shown.
7. **Finish.** Render the final at 2x (the default: 2160x2700). Save it where the user can find it and show it.
   If they change anything, render and show again. Posting or scheduling waits for their OK on the exact text and the exact image.

## Needs

- Python 3 and a Chromium-based browser. `render.py` looks for, in order: the `POST_IMAGE_CHROME` environment variable,
  a Playwright headless shell (`npx playwright install chromium` installs one), then Chrome, Chromium or Edge on the machine.
- Nothing else. Fonts are bundled (`assets/fonts/`, licences inside). No network, no API key.

## Limits and honesty

- Cost is $0. Do not call a paid image model for this unless the user asks and has seen the price.
- A good-looking picture is not proof it will get reach. Say so if asked.
- The example uses sample numbers on purpose. Never ship sample numbers in a real post.

## Files

- `scripts/render.py`: HTML to PNG. `--preview` also writes a 1x copy to look at. `{{SKILL_DIR}}` in a page is replaced with this folder.
- `assets/base.css`, `assets/fonts/`: fonts, paper colour, grain.
- `assets/examples/sample-mosaic.html` and `.png`: the worked example (28 emails, 9 replies, sample numbers).
