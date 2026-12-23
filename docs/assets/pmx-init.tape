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
Type "rm -rf /tmp/home && mkdir /tmp/home && unset GH_TOKEN GITHUB_TOKEN LC_ALL && export LANG=en_US.UTF-8 HOME=/tmp/home GH_CONFIG_DIR=$(mktemp -d) XDG_CONFIG_HOME=$(mktemp -d) GIT_AUTHOR_NAME=pmaster GIT_AUTHOR_EMAIL=pmaster@example.com GIT_COMMITTER_NAME=pmaster GIT_COMMITTER_EMAIL=pmaster@example.com PS1='$ ' && clear"
Enter
Sleep 500ms
Show

Type "scripts/pmx-init"
Sleep 300ms
Enter
Sleep 1.5s
# language (English)
Enter
Sleep 700ms
Type "my-shop"
Sleep 300ms
Enter
Sleep 900ms
# size, setup (apart), server, screens
Enter
Sleep 1.2s
Enter
Sleep 900ms
Enter
Sleep 900ms
Enter
Sleep 900ms
# folder structures: look at the other two, then pick the first
Down
Sleep 1.5s
Down
Sleep 1.5s
Down
Sleep 700ms
Enter
Sleep 700ms
# Kotlin package, infrastructure, way of working (fast), repeated mistakes
Enter
Sleep 700ms
Enter
Sleep 900ms
Enter
Sleep 900ms
Enter
Sleep 700ms
# GitHub name (no login shown, so typed)
Type "your-org"
Sleep 300ms
Enter
Sleep 700ms
# main folder for new projects (asked once; the temporary home), then the folder for this one
Enter
Sleep 700ms
Enter
Sleep 2s
# create the project?
Enter
Sleep 8s
# cross review: no (off by default; scripts/pmx-config cross-review later)
Enter
Sleep 1.5s
Type "cd /tmp/home/my-shop && ls"
Enter
Sleep 3s
