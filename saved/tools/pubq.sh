# pubq.sh msgfile : one commit with wip's tree on top of the last published one, to the default branch; the work branch gets the same plus its saved/ folder
cd /home/user/saber2/.claude/worktrees/wip; S=/tmp/claude-0/s/969735035246/scratchpad; P=$(cat $S/pub)
git fetch -q origin +refs/heads/claude/kind-clarke-3s3l3w:refs/remotes/origin/kc +refs/heads/claude/lightsaber-combat-game-lxw391:refs/remotes/origin/main_
[ "$(git rev-parse origin/main_)" = "$P" ] && git merge-base --is-ancestor $P origin/kc || { echo "remote moved"; exit 1; }
git diff $P HEAD | grep -inE "claude-|opus|sonnet|gmail" | cut -c1-120
C=$(git commit-tree HEAD^{tree} -p $P -F $1) || exit 1
if git cat-file -e origin/kc:saved 2>/dev/null; then export GIT_INDEX_FILE=$S/pubq.index; rm -f $GIT_INDEX_FILE; git read-tree $C && git read-tree --prefix=saved/ origin/kc:saved && T=$(git write-tree); unset GIT_INDEX_FILE
  M=$(printf 'Merge the published game into the work branch\n\nCo-Authored-By: Claude <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01UwtkCK7n5WHT97doW47PkA\n' | git commit-tree $T -p origin/kc -p $C); else M=$C; fi
git push -q origin $M:refs/heads/claude/kind-clarke-3s3l3w && git push -q origin $C:refs/heads/claude/lightsaber-combat-game-lxw391 && echo $C > $S/pub && git log --oneline -1 $C
