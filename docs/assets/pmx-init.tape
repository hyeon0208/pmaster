# Records the pmx-init wizard for the README. Run from the repository root: vhs docs/assets/pmx-init.tape
# Needs vhs (brew install vhs). The GitHub login is hidden (empty gh config) so no personal name shows, and the
# home folder, pmaster user config and git identity are temporary, so no personal path or name shows and your own config is untouched.
Output docs/assets/pmx-init.gif
Set Shell bash
Set FontSize 16
Set Width 1100
Set Height 720
Set TypingSpeed 60ms
Set Theme "Catppuccin Mocha"

Hide
Type "rm -rf /tmp/my-shop /tmp/home && mkdir /tmp/home && unset GH_TOKEN GITHUB_TOKEN && export HOME=/tmp/home GH_CONFIG_DIR=$(mktemp -d) XDG_CONFIG_HOME=$(mktemp -d) GIT_AUTHOR_NAME=pmaster GIT_AUTHOR_EMAIL=pmaster@example.com GIT_COMMITTER_NAME=pmaster GIT_COMMITTER_EMAIL=pmaster@example.com PS1='$ ' && clear"
Enter
Sleep 500ms
Show

Type "scripts/pmx-init"
Sleep 300ms
Enter
Sleep 1.5s
Type "my-shop"
Sleep 300ms
Enter
Sleep 700ms
# document language, Git mode (fast), backend, Kotlin package, frontend, design, infra, auto apply
Enter
Sleep 900ms
Enter
Sleep 900ms
Enter
Sleep 700ms
Enter
Sleep 700ms
Enter
Sleep 700ms
Enter
Sleep 700ms
Enter
Sleep 700ms
Enter
Sleep 700ms
# GitHub owner (no login shown, so typed)
Type "your-org"
Sleep 300ms
Enter
Sleep 700ms
# default folder for new projects (asked once)
Type "/tmp"
Sleep 300ms
Enter
Sleep 700ms
# folder for the new project: the suggested /tmp/my-shop
Enter
Sleep 1.5s
# create the project?
Enter
Sleep 8s
# cross review: no (off by default; scripts/pmx-config cross-review later)
Enter
Sleep 1.5s
Type "cd /tmp/my-shop && ls"
Enter
Sleep 3s
