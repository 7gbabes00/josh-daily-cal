# Josh's Day — daily checklist

Live site: https://7gbabes00.github.io/josh-daily-cal/ (GitHub Pages, **main** branch, root folder)

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app in one plain file. No build step: edit it, push it, and Pages serves it as-is. |
| `view.html` | Read-only live snapshot page (`view.html?g=<gistId>`). No login needed; refreshes every 5 minutes. |
| `worker/worker.js` | Source of the Cloudflare Worker at `https://jdc-sync.gbabes.workers.dev` that helpers sync through. Kept here for reference; it is deployed in Cloudflare, not by GitHub. |

## How `index.html` is laid out

The file has four marked sections:

1. **Sync engine (`window.JDC`)** — local save, GitHub Gist sync, per-item merge, history.
2. **App logic (`class Component`)** — the checklist content (`SEED`), due-date rules, check-offs, editing, day history.
3. **Screen template** — the HTML for the page and every dialog, filled from the values `renderVals()` returns.
4. **Tiny runtime** — redraws the page when state changes and wires up clicks, changes and typing.

To change the built-in checklist text, edit `SEED` in section 2. Items keep their IDs (`s4_<group>_<n>`), so changes merge into every device's data instead of duplicating.

## How sync works (do not change this behavior)

- Each device saves to its own browser first (`localStorage` key `jdc_data`), so the app works offline.
- The shared copy is one file, `jdc-data.json`, in one private GitHub Gist.
- Every save is **fetch the latest → merge → save**. The merge goes item by item and check by check (the newest change wins for each one), so people checking off at the same moment don't overwrite each other.
- Deletes are marked (`deletedAt`) rather than erased, so **Recover from history** can always bring items back. Restoring only adds items; it never removes anything.
- A save goes out about 1.2 seconds after a change, and right away when the app is closed or switched away from.
- A device that isn't connected shows a red **Not connected** bar, and one whose saves are failing shows **Not syncing**, so a phone can't quietly fall back to keeping check-offs to itself.
- Opening the app from a helper link (`#join=…`) shows only the passcode screen. A helper who loses the connection gets the same screen back with the link already filled in (`localStorage` key `jdc.helperLink`, which holds only the Worker address).

Two ways a device connects (Cloud sync dialog):

- **Owner devices (editing on):** a GitHub token (gist permission only) plus the Gist ID, pasted on each device. The app talks to the GitHub Gist API directly.
- **Helper phones (check off only):** the Worker share link plus a passcode, usually opened from a link ending in `#join=<worker address>`. The Worker holds the token and Gist ID, so helpers never see either one.

## Secrets

The token, Gist ID and passcode are stored **only** in each device's browser (`localStorage` key `jdc.cloudConfig.v1`). They never go into this repo, the data file, or the snapshot page. The Worker keeps its own copy in Cloudflare's encrypted settings (`GIST_TOKEN`, `GIST_ID`, `PASSCODE`).

## Shipping a change

1. Edit `index.html` (or `view.html`).
2. Open it locally in a browser to check it.
3. Commit and push to `main`. GitHub Pages updates in a minute or two.

Phones pick up the new code the next time the page is reloaded. **Pull** only moves checklist data; it never delivers code.
