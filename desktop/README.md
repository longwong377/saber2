# Wolfnote for Steam

A window around the packed game, and a bridge to Steam. With no app number, no Steam running, or on a page in a browser, the game plays just the same.

    cd desktop
    npm install
    npm start          # play it
    npm run cut        # cut every shape once, into app/cut (minutes; only what changed the next time)
    npm run honours    # ACHIEVEMENTS.md, achievements/*.png and presence.vdf, from src/honours.js
    npm run build      # game + cut + out/<system>-unpacked, the folder that Steam uploads

Windows can be built from Linux too: `npm run build`, then `npx electron-builder --win --publish never`. The Mac version needs a Mac. Steam takes the folder as it is: no installer.

## What the owner has to do

1. **Account.** Join Steamworks (partner.steamgames.com), pay the fee, make the app. Steam gives an **app number**.
2. **The number.** Write it in `steam.json`: `{ "app": "1234560" }`. That is the only place. (For one try without editing: `WOLF_STEAM_APP=1234560 npm start`.) Then build again.
3. **Achievements.** Copy the table in `ACHIEVEMENTS.md` into Stats & Achievements, with the pictures from `achievements/`. The API names must be exact. The other languages: upload `achievements.vdf` under Achievement Localization.
4. **Rich presence.** Community, Rich Presence Localization: upload `presence.vdf`.
5. **Co-op.** Nothing to fill in. Steam's own lobbies and messages carry it. Try it with two accounts on two machines before release: nobody has yet.
6. **Cloud save.** The save is one file, `wolfnote.json`. In Auto-Cloud: root `WinAppDataRoaming`, folder `Wolfnote`, file `wolfnote.json` (Mac: `MacAppSupport`, Linux: `LinuxXdgConfigHome`).
7. **Upload.** One depot for each system, each with its `out/<system>-unpacked` folder. What to start: `Wolfnote.exe` on Windows, `wolfnote` on Linux. Turn on the Steam Overlay. `npm run steam` writes the files SteamPipe wants into `out/steam` and prints the one line to type. If your depots have other numbers than the three after the app, put them in `steam.json`: `"depots": { "win": "…", "linux": "…", "mac": "…" }`.
8. **Steam Deck.** The Windows or the Linux folder will do. Ask for the Deck review once it has been held in somebody's hands.
9. **Controller.** In Steam Input choose the ready-made "Gamepad" layout: the game reads any pad itself, shows the right pictures for it, and lets every button be moved.
10. **Signing.** Certificates for Windows and Mac are bought by a person. What a signed Mac build may do is in `mac.plist`. electron-builder signs by itself once the certificate is in the keychain.
11. **Publish** the Steamworks changes. Until then achievements and rich presence do nothing.

Text for the store page: `STORE.md`, in all five languages.

## How it holds together

- `steam.cjs`: all that touches Steam, through the package `steamworks.js`. The page sees one small object, `WOLF_STEAM`, made in `preload.cjs`. If there is no Steam there is no such object.
- `src/steampipe.js`: co-op over Steam. Ten letters are a Steam lobby; five letters are a call from the browser game, and those still work.
- `src/honours.js`: the achievements, and the line friends see.
- `src/readycut.js` and `tools/cut.mjs`: the shapes that come cut already. A shape that changed since is simply carved on the player's machine, as in the browser.
- `node --import ./tools/lab-hook.mjs tools/smoke-steam.mjs` plays co-op between three pretend friends over a pretend Steam (`tools/fakesteam.mjs`).
- `WOLF_STEAM_FAKE=<file>` puts a pretend Steam under the real window, only when it is not packed.
- `.github/workflows/desktop.yml` builds the game on Windows, Mac and Linux whenever something here changes, starts it, and goes into a field (`WOLF_CHECK=1`). It publishes nothing.
- The window comes back where it was. With more than one screen, Settings, Picture says which one.
