#!/usr/bin/env python3
"""
wr4ktz ascii player — plays a gallery piece in your terminal (color, looping).
Works in a-Shell / a-Shell mini (Python built in) and iSH (apk add python3).
Stdlib only, no pip.

  python3 play.py <slug>            # play a piece, looping (Ctrl-C to quit)
  python3 play.py --list            # list every slug + title
  python3 play.py ghoul --once      # play through one time
  python3 play.py reaper --cols 70  # force a width
  python3 play.py face-showcase --256   # 256-color (if truecolor looks wrong)

Tip: small pieces play best on a phone. Big ones (reaper, ghoul) download
tens of MB and run slow in iSH; try --cols 60 or a-Shell for those.
"""
import sys, os, struct, time, shutil, urllib.request

BASE = "https://wraktz-ai.github.io/wr4ktz.github.io"
RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"
GAIN = 1.14  # match the site's brightness

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "wr4ktz-play"})
    return urllib.request.urlopen(req, timeout=60).read()

def rgb256(r, g, b):
    if abs(r-g) < 12 and abs(g-b) < 12:                       # gray ramp
        return 232 + min(23, (r*24)//256) if r > 8 else 16
    return 16 + 36*(r*6//256) + 6*(g*6//256) + (b*6//256)

def main(a):
    if "--list" in a:
        import json
        m = json.loads(fetch(BASE + "/art/manifest.json"))
        for p in m["pieces"]:
            print(f"  {p['slug']:<20} {p.get('title','')}")
        return
    args = [x for x in a if not x.startswith("--")]
    slug = args[0] if args else "ghoul"
    force_cols = next((int(a[i+1]) for i, x in enumerate(a) if x == "--cols"), 0)
    fps_ovr = next((float(a[i+1]) for i, x in enumerate(a) if x == "--fps"), 0)
    once = "--once" in a
    c256 = "--256" in a

    data = fetch(f"{BASE}/art/{slug}.bin")
    ver, fps, C, R, NF, PS = struct.unpack_from("<BBHHHH", data, 0)
    pal = data[10:10 + PS*3]
    idx = data[10 + PS*3:]
    fps = fps_ovr or fps or 24

    # per-palette-index: glyph char + color escape
    glyph, esc = [], []
    for k in range(PS):
        r, g, b = pal[k*3], pal[k*3+1], pal[k*3+2]
        lum = (0.299*r + 0.587*g + 0.114*b) / 255.0
        glyph.append(RAMP[min(len(RAMP)-1, int((lum**0.82)*(len(RAMP)-1) + 0.5))])
        r, g, b = (min(255, int(v*GAIN)) for v in (r, g, b))
        esc.append(f"\x1b[38;5;{rgb256(r,g,b)}m" if c256 else f"\x1b[38;2;{r};{g};{b}m")

    # fit to terminal (grid rows already carry the 2:1 cell correction)
    tw, th = shutil.get_terminal_size((80, 24))
    tc = force_cols or min(C, tw)
    tr = max(1, round(R * tc / C))
    if tr > th - 1:
        tr = th - 1; tc = max(1, round(C * tr / R))
    sx = [x * C // tc for x in range(tc)]
    sy = [y * R // tr for y in range(tr)]

    sys.stdout.write("\x1b[2J\x1b[?25l")
    try:
        while True:
            for f in range(NF):
                base = f * C * R
                out = ["\x1b[H"]; last = -1
                for yy in sy:
                    row = base + yy * C
                    for xx in sx:
                        k = idx[row + xx]
                        if k != last:
                            out.append(esc[k]); last = k
                        out.append(glyph[k])
                    out.append("\n")
                sys.stdout.write("".join(out)); sys.stdout.flush()
                time.sleep(1.0 / fps)
            if once:
                break
    except KeyboardInterrupt:
        pass
    finally:
        sys.stdout.write("\x1b[0m\x1b[?25h\n")

if __name__ == "__main__":
    main(sys.argv[1:])
