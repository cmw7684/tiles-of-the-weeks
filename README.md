# Tiles of the Weeks

Daily American mahjong drills. A static site with no build step, hosted on GitHub Pages.

- Every rack is dealt in the browser from the date, so nothing needs topping up.
- `js/card.js` is an original practice card, not the National Mah Jongg League's. Its year section changes by itself each April.
- `js/calls.js` holds the written questions for Make the Call; `js/puzzlers.js` deals the rest.

- `content/card.enc.json` is the player's own card, encrypted (AES-GCM, PBKDF2 key from her password). Without the password the app uses the practice hands. Never commit the readable hands, the photos or the password.

With every update, change `BUILD` in `js/app.js`. It shows in Options, beside the refresh button.

Hosting: Settings > Pages > Deploy from a branch > `main` / `(root)`.
