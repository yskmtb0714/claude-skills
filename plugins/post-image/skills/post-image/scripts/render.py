#!/usr/bin/env python3
"""Render an HTML page to a PNG with a headless Chromium. Free, local, no image model.

  render.py page.html out.png [--w 1080] [--h 1350] [--scale 2] [--preview]

- out.png is the final file. Default scale is 2, so a 1080x1350 page becomes 2160x2700.
- --preview also writes out.preview.png at 1x. Open THAT one and look at it.
  Rendering without looking is not finishing.
- A page may write {{SKILL_DIR}} anywhere (for example in the stylesheet link). It is replaced with
  this skill's folder before rendering, so the page does not need an absolute path.
- Browser, first match wins:
    1. the POST_IMAGE_CHROME environment variable (a path to any Chrome or Chromium binary)
    2. a Playwright headless shell (install: `npx playwright install chromium`)
    3. Chrome, Chromium or Edge installed on the machine
  Only route 2 was tested by the author, on macOS. Routes 1 and 3 use standard Chrome flags but are untested.
"""
import argparse, glob, os, shutil, subprocess, sys, tempfile
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent


def playwright_shells():
    home = Path.home()
    roots = [home / "Library/Caches/ms-playwright", home / ".cache/ms-playwright"]
    local = os.environ.get("LOCALAPPDATA")
    if local:
        roots.append(Path(local) / "ms-playwright")
    if os.environ.get("PLAYWRIGHT_BROWSERS_PATH") and os.environ["PLAYWRIGHT_BROWSERS_PATH"] != "0":
        roots.insert(0, Path(os.environ["PLAYWRIGHT_BROWSERS_PATH"]))
    found = []
    for r in roots:
        for pat in ("chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell",
                    "chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell.exe"):
            found += sorted(glob.glob(str(r / pat)))
    return found


def system_browsers():
    names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome", "msedge", "microsoft-edge"]
    found = [p for p in (shutil.which(n) for n in names) if p]
    for p in ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
              "/Applications/Chromium.app/Contents/MacOS/Chromium",
              "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
              r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
              r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"]:
        if Path(p).exists():
            found.append(p)
    return found


def find_browser():
    env = os.environ.get("POST_IMAGE_CHROME")
    if env:
        if Path(env).exists():
            return env
        sys.exit(f"POST_IMAGE_CHROME points to a file that does not exist: {env}")
    shells = playwright_shells()
    if shells:
        return shells[-1]
    others = system_browsers()
    if others:
        return others[0]
    sys.exit("No Chrome or Chromium found. Run `npx playwright install chromium`, "
             "or set POST_IMAGE_CHROME to a Chrome or Chromium binary.")


def shot(page, out, w, h, scale):
    browser = find_browser()
    is_shell = "headless-shell" in Path(browser).name
    src = Path(page).resolve()
    text = src.read_text(encoding="utf-8")
    tmp = None
    if "{{SKILL_DIR}}" in text:
        # written next to the page so relative paths in the page still work
        tmp = src.with_name("." + src.stem + ".render.html")
        tmp.write_text(text.replace("{{SKILL_DIR}}", SKILL_DIR.as_uri()), encoding="utf-8")
        src = tmp
    profile = None
    cmd = [browser, "--headless" if is_shell else "--headless=new", "--disable-gpu", "--hide-scrollbars",
           f"--force-device-scale-factor={scale}", f"--window-size={w},{h}",
           "--virtual-time-budget=4000", "--run-all-compositor-stages-before-draw", f"--screenshot={out}"]
    if not is_shell:
        # a full browser: use a throwaway profile so a Chrome you already have open is left alone
        profile = tempfile.mkdtemp(prefix="post-image-")
        cmd += [f"--user-data-dir={profile}", "--no-first-run", "--no-default-browser-check"]
    cmd.append(src.as_uri())
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
    finally:
        if tmp and tmp.exists():
            tmp.unlink()
        if profile:
            shutil.rmtree(profile, ignore_errors=True)
    if not Path(out).exists():
        sys.exit("render failed: " + (r.stderr or r.stdout)[-400:])


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("page")
    ap.add_argument("out")
    ap.add_argument("--w", type=int, default=1080)
    ap.add_argument("--h", type=int, default=1350)
    ap.add_argument("--scale", type=float, default=2)
    ap.add_argument("--preview", action="store_true")
    a = ap.parse_args()
    out = Path(a.out).resolve()
    shot(a.page, str(out), a.w, a.h, a.scale)
    print(out, int(a.w * a.scale), "x", int(a.h * a.scale))
    if a.preview:
        pv = out.with_name(out.stem + ".preview.png")
        shot(a.page, str(pv), a.w, a.h, 1)
        print(pv, a.w, "x", a.h, "(open this one to look)")
