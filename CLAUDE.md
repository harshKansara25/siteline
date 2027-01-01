# Siteline

A personal Chromium browser for Windows, built on Electron. Two ideas drive it: a liquid glass interface with one slim row at the top (the current tab *is* the address field), and a bridge to Safari on the iPhone. The name is "sightline" spelled with "site".

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Run from source. Saving in `ui/` reloads the window, saving in `src/` restarts the app. Ctrl+Alt+I inspects Siteline's own interface. |
| `npm test` | Unit tests, then about 130 end-to-end checks in the real browser. Screenshots land in `shots/`: look at them after any visual change. To save time run the parts side by side: `node test/e2e.js 1` and `2`, `node test/settings.js 1`, `2` and `3`, `node test/menus.js 1`, `2` and `3`, `node test/extras.js`, `node test/touch.js`, `node test/passwords.js`. Not while the computer is busy, with a game for example: tests then fail that are fine. Only part 2 of the menu tests touches the real clipboard, and it puts back what was there; it fails while Windows is locked, because no program can open the clipboard then. |
| `npm run test:github` | The same tests as GitHub sees them: a window of 1024 by 720 and longer waits. `npm run test:github -- touch` runs one file. Use it after changing a test or anything that depends on the size of the window. |
| `npm run ship` | Test here, then a practice run on GitHub, and only when both pass raise the version, commit, tag, push. GitHub builds the installer and installed copies update themselves. For a bigger step: `npm version minor`. |
| `npm run dist` | Build the installer here, into `dist/`, without publishing. |
| `npm run practice` | Practice run: GitHub tests and builds the newest commit, and publishes nothing. It makes the commit public. |
| `npm run engine -- --dry` | Show which Chromium, Bitwarden and updater versions are due. |
| `npm run icon` | Rebuild the PNG and ICO after editing `ui/icon.svg`. |

Three copies never share data: the installed app uses `%APPDATA%\Siteline`, source runs use `%APPDATA%\Siteline Dev` and show a small "dev" label, tests use a throwaway folder.

## Where things are

- `src/main.js` window, tabs' permissions and popups, downloads, closing and starting again, picture in picture, and `api`: every call the interface can make. Right-click menus: `context()` remembers what was clicked, the interface draws the menu and only names a choice, `ON_PAGE` carries it out
- `src/profile.js` picks the data folder; copies data over from Kinara, the old name
- `src/updates.js` self-updating; log in `%APPDATA%\Siteline\updates.log`
- `src/vault.js` runs the official Bitwarden CLI; `matches()` and `forFill()` decide which site a login may go to
- `src/hello.js` Windows Hello: seals Bitwarden's session key so that only a face, fingerprint or PIN check opens it
- `src/icloud.js` mirrors iCloud bookmarks out of Edge or Chrome; watches iCloud Drive for Safari exports
- `src/permissions.js` what a site may use, and how a site's answer and the defaults combine
- `src/handoff.js` opens things in Chrome or Edge that only work there
- `src/adblock.js` blocks ads with EasyList and EasyPrivacy, fetched at run time into the profile's `filters/`
- `build/installer.nsh` registers Siteline as a browser with Windows
- `src/safari.js` reads and writes Safari's export format
- `src/store.js` SQLite storage
- `src/reader.js` Reader: finds a page's article and draws it inside that page, in a script world of its own
- `src/picture.js` a picture of a whole page, joined from what is in view while it scrolls through
- `src/links.js` takes tracking codes out of a link that is copied
- `src/preload-page.js` the only code that runs beside every web page; it reports which sign-in box was clicked, and the list of logins is drawn in `ui/ui.js`, out of the page's reach
- `ui/settings.js` Settings, as a panel on the right (the default) or a full page: one function per section in `PAGES`, shared by both, so a new setting shows up in each. Values live in `S.settings`; what only the main process knows comes from `settings-info`
- `flags.json` in the profile holds the two settings Chromium needs before it starts (graphics, third-party cookies)
- `ui/glass.js` the glass: `shape()` bends the page along a panel's rim, `FROST` is how milky each strength is
- `ui/menus.js` right-click menus, page source, start page tiles, pinned tabs, the speaker on tabs with sound, the downloads button with its panel and animation. It loads before `ui.js`, so nothing in it may use `ui.js` while loading
- `ui/split.js` split view: two tabs that know each other. `cur()` is the active page, `beside(cur())` the other one on show
- `ui/quick.js` quick search (Ctrl+K): tabs, commands, bookmarks and history. A new command goes into `commands()`
- `ui/peek.js` the card under a tab when the mouse rests on it
- `ui/touch.js` two fingers on a touchpad: swiping goes back and forward, pinching magnifies the page. `frame()` puts every page (`t.wv`) into a frame that can scroll (`t.pane`)
- `ui/ui.js` the rest of the interface, plain JavaScript
- `.github/workflows/` `release.yml` tests each file on its own machine and builds on a version tag (a new test file goes into its list and into `npm test`), `engine.yml` updates Chromium every week

## Rules that protect the person using it

This browser holds passwords and updates itself. Don't loosen any of these to make something work; say what the trade-off is and ask.

- Web pages stay sandboxed with context isolation and no Node. `will-attach-webview` in `main.js` enforces it.
- A login is only filled when the page's registrable domain matches and the page is https (or this machine). The page never triggers a fill by itself, and the list under a sign-in box opens only on a real click or Tab. A box inside a frame counts only when the frame and every page around it belong to the login's site (`forFill()` with all their addresses). apple.com and icloud.com are treated as one site, as Bitwarden does; don't add other pairs unless one company runs both.
- The master password goes to the CLI through its environment: never a command-line argument, a file or a log. Bitwarden's session key may be on disk only while the person has turned on Windows Hello unlocking, and only sealed by `hello.js`.
- The address field always shows the page that is really open. `trueUrl()` in `ui.js` puts the old address back when a new page is never reached.
- A copied password leaves the clipboard after 30 seconds and when Siteline closes. In this Electron `clipboard.readText()` answers with a promise: forgetting `await` broke this once.
- Build interface elements with `el()` and `text:`. Never put a page's title, URL or any other outside text into `innerHTML`.
- The installed app must not have a way to change its update address, and downloads must keep their SHA-512 check.
- Think twice before adding a package. New versions wait at least 3 days (`.npmrc`), Bitwarden's 14 (`tools/engine.js`), because a hijacked `@bitwarden/cli` was on npm for about 90 minutes in April 2026.
- Never run `npm audit fix --force`. The warnings are inside `@bitwarden/cli`'s own pinned packages, mostly for its server mode, which Siteline doesn't use. The fix is Bitwarden's next release.
- This repository is public, and so is every old version of every file. No tokens and no personal data: nothing that shows who uses it, where they are, or what they do, read or like. Test data is made up from neutral things and `.example` addresses.

## Style

- Interface text is short, plain and in sentence case. Errors say what happened and what to do next.
- Glass is for things that float over a page. The top row never covers the page. Safari on the iPhone is the reference for how it looks. `tone()` in `ui.js` makes a panel light or dark by what is behind it; `deep` keeps a dark panel readable over a light page. Menus have no title and no boxes, only groups with a line between them, and are as wide as their words. Customise has three strengths: Clear, Regular, Frosted.
- While a page is in full screen, only a modal `<dialog>` can be clicked, so the right-click menu is one then.
- A new shortcut goes into `PAGE_FIRST` if sites use the key too: it works through a menu bar that is never shown, so the page gets the key first. Only tabs, the address field, zoom and passwords are in `KEYS`, where Siteline comes first.
- Closing a tab, a window or Siteline by hand asks first when the page would lose unsaved words (`mayClose()`, `closeTabs()`). Code that closes tabs for the person goes through `closeTabs()`.
- Whatever the page menu asks a page first is given 300 ms, so a page that hangs can't hold the menu up.
- The frame around a page has room to its left and right only. With room above or below, a page at its top doesn't follow at once when the fingers turn round. Show, hide and place `t.pane`, not `t.wv`, and divide by `t.mag` to get from the window to the page's own pixels.
- When the mouse jumps between a page and the interface, neither hears it enter or leave. Something that must close then asks the page with `watch` (see `peek.js`).
- Fix the cause when a test fails; don't relax the test.

## Not done yet

- First built on Linux. Still to confirm on Windows: window buttons next to the top row, the real iCloud Drive and Edge folders, a real Bitwarden sign-in, a real iPhone export, and installing over a running copy.
- No phishing blocklist. Settings says so.
- "Open in new window" gives a plain window without tabs or an address field; its title starts with the real site.
- Google account sign-in: `prepare()` in `main.js` adds Siteline's name to the user agent for accounts.google.com only. Without it Google answers "This browser or app may not be secure"; its rules ask a browser to give its own name there. Don't add the name for every site: WhatsApp Web turns it away. Google also says it doesn't allow browsers built on frameworks like CEF, so it could still refuse Electron one day. Don't pose as another browser to get past that; `refusedByGoogle()` offers Chrome instead. A complete sign-in with a real account worked on 31 December 2026.
- The ad blocker works on requests and styles only, so ads that need script to remove (YouTube's) can get through.
- No Chrome extensions and no DRM video. Logins in a page's shadow DOM (Reddit), or in a frame from a different site than the page, aren't filled.
- The installer isn't code-signed, so Windows warns on the first install. Updates don't trigger the warning.
