# Cloud backup for playtests

Saves live in the player's browser. For playtesters we want their saves, learning log included, without anyone emailing codes around. Cloud backup sends a player's full backup (the same text as **Back up a save**) to a private inbox. The inbox files each backup in Aaron's Google Drive under **Runewise playtests / _player_ /**.

It's off unless both of these hold:

1. The build has an inbox address: `VITE_SYNC_URL=<web app URL> npm run package:demo`.
2. The browser was set up with a link: `https://images.kuanlab.yale.edu/nginx_share/Aaron/runewise/#sync=<player>.<key>`.

Once set up, the game backs up after a save when:

- the browser has just been set up, or the player switched save slots;
- a lesson or chapter was finished (a small "Progress backed up" toast shows);
- it has been 10 minutes of play since the last backup;
- the tab is hidden or closed, at most once every 2 minutes.

Failed tries wait a minute and then go again with the next save. The title screen shows "Cloud backup on for _player_ · last backup …".

`#sync=off` turns backup off in that browser. Builds without `VITE_SYNC_URL`, such as the claude.ai artifact, have no backup at all.

## Privacy

- **Write-only.** The inbox URL can only add files. Nothing can be listed or read back through it, and it answers anything without a valid key with `bad-key`.
- **Keys stay out of public places.** Each player has a random 32-character key.
  - Plain keys: `~/runewise-playtests/.cloud-keys` on Aaron's laptop (mode 600).
  - The inbox only holds their SHA-256 hashes, in `tools/cloud-sync/Keys.js`. That file is gitignored, because the repo and the game folder are public.
  - The setup link carries the key in the `#` part, which browsers never send to the server. The game removes it from the address bar right away and keeps it in that browser's localStorage.
  - Anything else served from the same web origin could read that localStorage. The worst a stolen key allows is adding junk files to that player's folder; change the key if that happens.
- **The script can't see the rest of Drive.** It runs as Aaron with the `drive.file` scope only, so it can touch only the files and folders it created.
- **Not on the lab web server.** Copies of playtest data on the KuanLab collection go in `/runewise_playtests/`, which nginx doesn't serve. Never put them under `nginx_share/`.

## The inbox: `tools/cloud-sync/`

- `Code.js`: a Google Apps Script web app (runs as the deployer, open to anyone, key-checked). Tested against fake Google services in `src/save/cloudInbox.test.ts`.
- `appsscript.json`: the `drive.file` scope, the Drive v3 advanced service, and the web app settings.
- `Keys.js`: the key hashes (gitignored).

One-time setup, in Aaron's Google account:

1. Turn on **Google Apps Script API** at <https://script.google.com/home/usersettings>.
2. Run `clasp login` and allow it.
3. Create, push and deploy:
   ```sh
   cd tools/cloud-sync
   clasp create-script --type standalone --title "Runewise cloud backup" --rootDir .   # writes .clasp.json (gitignored)
   clasp push -f
   clasp create-deployment -d inbox   # prints the deployment id
   ```
   The web app URL is `https://script.google.com/macros/s/<deployment id>/exec`.
4. Open the script (`clasp open-script`), pick `setup`, press **Run** and allow it.
   - Google shows "Google hasn't verified this app", because it's your own script: choose Advanced, then Go to Runewise cloud backup.
   - This makes the Drive folder and logs its link.

Updating the inbox's code or keys keeps the same URL: `clasp push -f && clasp update-deployment <deployment id> -d "<what changed>"`.

## Adding a player

```sh
umask 077; printf '%s %s\n' <player> "$(openssl rand -base64 24 | tr '+/' '-_' | tr -d '=')" >> ~/runewise-playtests/.cloud-keys
```

Then:

1. Regenerate `Keys.js` from that file (each line becomes `'<player>': '<sha-256 of key>'`).
2. Push and update the deployment.
3. Send the player their setup link.

Player names are lowercase letters, digits, `-` or `_`.

## Checking it

- `node scripts/cloud-check.mjs`
  - Builds against a local fake inbox: `VITE_SYNC_URL=http://127.0.0.1:8765/exec npx vite build --mode game && node scripts/inline.mjs game`.
  - Opens a setup link in a fresh headless browser, starts a game, and checks the backup that arrives.
- `GAME=<release URL> INBOX=real CLOUD_TEST_KEY=<the test player's key> node scripts/cloud-check.mjs` does the same against the real inbox. Its files land in the `test` folder.
