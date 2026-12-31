# Siteline

A Chromium browser for Windows with a liquid glass interface and a bridge to Safari on iPhone.

**Install:** download `Siteline-Setup` from the latest release. It isn't code-signed, so Windows asks once: More info, then Run anyway. After that it keeps itself up to date.

| Data | iPhone to PC | PC to iPhone |
|---|---|---|
| Bookmarks | Live. iCloud for Windows puts Safari bookmarks into Edge or Chrome, and Siteline mirrors them | Export file |
| History, Reading List | A Safari export saved to iCloud Drive › Downloads, which Siteline spots | Export file |
| Passwords | Bitwarden | Bitwarden |

## Develop

Needs Node.js 22.12 or newer and Git.

    npm ci
    npm run dev      run it, with live reload
    npm test         unit and end-to-end tests
    npm run ship     test, tag and release a new version

`CLAUDE.md` describes how the code is organised and the rules it follows.

## Updates

- Pushing a version tag builds the installer on GitHub and publishes it. Installed copies check every four hours.
- Every week, GitHub takes the newest settled Chromium, runs all the tests, and releases it only if they pass.

## Limits

No Chrome extensions (Apple's iCloud Bookmarks one goes in Chrome or Edge, and Siteline copies from there), no DRM video (Netflix, Prime Video), and no phishing blocklist. Use another browser for banking.

Not affiliated with Apple, Google or Bitwarden. Third-party licences are in `licenses/`.
