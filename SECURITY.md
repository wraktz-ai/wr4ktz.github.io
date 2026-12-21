# Security

## Reporting a problem

Please report security issues privately through
[GitHub's private vulnerability reporting](https://github.com/wraktz-ai/wr4ktz.github.io/security/advisories/new),
not in a public issue. You'll get a reply as soon as possible.

## How the site is protected

This is a static site on GitHub Pages: no server code, no accounts, no cookies, no third-party scripts,
fonts, analytics or trackers. Everything it loads comes from its own origin.

- **Content Security Policy** on every page: `default-src 'none'`, scripts and styles from this origin only,
  no inline scripts, inline event handlers or inline styles, no plugins, workers or frames,
  `base-uri` and `form-action` locked, and `upgrade-insecure-requests`.
- **Trusted Types** are required. `guard.js` makes the only allowed policy; it checks every HTML string the
  site writes and only allows runtime scripts at `art/<slug>.js`.
- **Clickjacking**: the pages refuse to render inside a frame.
- **Input checks**: piece slugs from the URL, the manifest and local storage must match `[a-z0-9-]`;
  everything shown as text is escaped.
- **HTTPS only**: GitHub Pages redirects HTTP and sends HSTS.
- **No referrer** is sent anywhere.
- Internal notes (`CLAUDE.md`, `README.md`, this file) are excluded from the published site.
