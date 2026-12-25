# Builder brief (all lanes)
Game: Wolfnote, browser action game. Plain ES modules in src/ (very dense lines), three.js + Rapier in vendor/, no build step, all art and sound made in code. Read HANDOFF.md first (skim).
Rules
- Work ONLY in your own git worktree. Commit there with clear messages. Do NOT push, do not touch other branches, do not open PRs.
- End commit messages with these two lines:
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01UwtkCK7n5WHT97doW47PkA
- Edit only the files your lane owns. Other lanes and the lead are editing the rest at the same time.
- Never put a model name in code. No Star Wars words. No Math.random in seeded code. No new dependencies. No sexualised outfits.
- `//` inside a dense one-line function swallows the rest of the line: run `node --check` on every file you edit, then boot.
- Every sound name must exist in audio.js. Nothing imported by modes.js may import lessons.js, ui.js or kinpage.js.
- `npm test 2>&1 | grep -v "^ok"` must end in "all good".
Looking at the game
- Copy /tmp/claude-0/s/969735035246/scratchpad/live.mjs and any *.mjs there you like (cine.mjs, fights.mjs, talk.mjs, coop.mjs, coop2.mjs, menus.mjs, bt.mjs, mont.py...) into your own new folder /tmp/claude-0/s/969735035246/scratchpad/lane_<name>/ and work from there. Do not write into other folders of the scratchpad.
- Serve your worktree with `python3 -m http.server <your port>` in the background; run scripts with env S=<your folder> BASE=http://localhost:<port>/index.play.html . The script must import live.mjs from your folder. Pictures go to $S/shots (make it). Shell env does not persist between calls.
- At most ONE browser at a time per lane: the box has 4 cores. Keep each command under 110 s. When a script times out, its picture is an OLD one: check timestamps.
- LOOK at pictures with Read before you say something looks right. Say "unverified" for anything you did not see. Stop only programs you started.
Finish with a report under 250 words: what changed, what you saw working, what is not verified, commit hash, worktree path.
