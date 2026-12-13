# post-image

The picture for an X or LinkedIn post, made by Claude Code the way a designer would: draw it, look at it, fix it, look again.

![A sample card: a huge 9, a key, and 28 envelopes where 9 are coloured](skills/post-image/assets/examples/sample-mosaic.png)

(Sample numbers, made up for the example.)

My first post images were a title and three table rows. They looked like it. The fix was not a better prompt. It was making Claude look at its own work.

## How it works

1. **One claim, one number.** The picture is about the single number in your post. Nothing else gets to shout.
2. **Draw the number.** One envelope per email, one square per post. You can count the picture, so it proves the number.
3. **Write a small web page, render it to a PNG.** A local headless browser does it. Free.
4. **Open the PNG and list what is wrong.** Overlaps, cut-off text, a number that doesn't match the post, an arrow touching a word.
5. **Fix it and look again.** At least 3 times, usually 5 to 9. The page is thrown away. You keep the PNG.

The loop comes from how [Lenny Enderle](https://x.com/lenny_enderle) describes making his own post images: a web page Claude writes, renders and opens before it posts anything. I rebuilt it from what he has posted. I haven't seen his files, and this isn't his skill.

## Install

In Claude Code:

```
/plugin marketplace add yskmtb0714/claude-skills
/plugin install post-image@yusuke-skills
```

You need Python 3 and a Chromium-based browser for the render step. The easy way:

```
npx playwright install chromium
```

Fonts are bundled, so there is no network step and no API key.

## Use

```
/post-image a card for my post: I emailed 28 people, 9 replied, nobody has paid yet
```

Or say "make the image for this post" and paste the post. Ask for another size if you want one ("1200x675").

## What it costs

Nothing extra. It renders locally and calls no image model. It does take several render-and-look rounds per picture, so it uses more of your Claude usage than a one-shot image would.

## What it won't do

- Post or schedule. You see the exact text and the exact image first.
- Invent numbers. It draws the ones you gave it, and checks the picture against your post text.
- Draw fake brand logos. A real logo or none.
- Promise reach. A better picture is not proof of more views.

## What I tested

Rendering with Playwright's headless shell on macOS. The other routes in `scripts/render.py` (the `POST_IMAGE_CHROME` variable, Chrome, Chromium or Edge already on your machine) use standard flags but I haven't run them. If one fails, tell me.

## Fonts

Geist, Geist Mono, Instrument Serif and Caveat (SIL Open Font License) and Permanent Marker (Apache 2.0), bundled unchanged. Licences are in `skills/post-image/assets/fonts/`. The MIT licence below covers the rest.

## Licence

MIT.
