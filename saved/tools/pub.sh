# pub.sh msgfile : one commit with wip's tree on top of the last published one, to both branches
cd /home/user/saber2/.claude/worktrees/wip; S=/tmp/claude-0/s/969735035246/scratchpad; P=$(cat $S/pub)
git fetch -q origin +refs/heads/claude/kind-clarke-3s3l3w:refs/remotes/origin/kc +refs/heads/claude/lightsaber-combat-game-lxw391:refs/remotes/origin/main_
[ "$(git rev-parse origin/kc)" = "$P" ] && [ "$(git rev-parse origin/main_)" = "$P" ] || { echo "remote moved"; exit 1; }
git diff $P HEAD | grep -inE "claude-|opus|sonnet|gmail" | cut -c1-120
C=$(git commit-tree HEAD^{tree} -p $P -F $1) && git push -q origin $C:refs/heads/claude/kind-clarke-3s3l3w && git push -q origin $C:refs/heads/claude/lightsaber-combat-game-lxw391 && echo $C > $S/pub && git log --oneline -1 $C && git -C /home/user/saber2 merge -q --ff-only $C && git -C /home/user/saber2 log --oneline -1
