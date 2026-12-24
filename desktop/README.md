# Wolfnote for Steam

A window around the packed game. Nothing here changes how the game plays.

    cd desktop
    npm install
    npm start          # play it
    npm run build      # makes out/<system>-unpacked, the folder that Steam uploads

Windows can be built from Linux too: `npx electron-builder --win --publish never`. The Mac version needs a Mac. Steam takes the folder as it is: no installer.

The save is one file, `wolfnote.json`, in the player's own app folder. For Steam Cloud, add it in Auto-Cloud: root `WinAppDataRoaming`, folder `Wolfnote`, file `wolfnote.json` (Mac: `MacAppSupport`, Linux: `LinuxXdgConfigHome`).

Still to come, and only the owner can do these: a Steam developer account, an app number, the store page, code signing for Windows and Mac.

Text for the store page: `STORE.md`.
