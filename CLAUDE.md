# Instructions

- When giving UI steps, describe the exact control on screen (e.g. "check the Secret box"), never ambiguous wording like "pick type Secret". Avoid the word "type" unless it means typing text.
- `index.html` must stay a single plain file with no build step and no external scripts; GitHub Pages serves it as-is. See README.md for its layout.
- Keep the sync behavior: every save is fetch latest → per-item merge → save. Never replace remote data wholesale, and never hard-delete items (use `deletedAt`).
- Never put a GitHub token, Gist ID or passcode in any file in this repo.
