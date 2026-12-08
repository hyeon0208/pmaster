# Records the pmx-init wizard for the README. Run from the repository root: vhs docs/assets/pmx-init.tape
# Needs vhs (brew install vhs). The GitHub login is hidden (empty gh config) so no personal name shows.
Output docs/assets/pmx-init.gif
Set Shell bash
Set FontSize 16
Set Width 1100
Set Height 720
Set TypingSpeed 60ms
Set Theme "Catppuccin Mocha"

Hide
Type "rm -rf /tmp/my-shop && unset GH_TOKEN GITHUB_TOKEN && export GH_CONFIG_DIR=$(mktemp -d) PS1='$ ' && clear"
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
# document language, branch strategy, auto commit, auto push, backend, Kotlin package, frontend, design, infra, auto apply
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
Enter
Sleep 700ms
Enter
Sleep 700ms
Enter
Sleep 700ms
Enter
Sleep 700ms
Type "your-org"
Sleep 300ms
Enter
Sleep 700ms
Type "/tmp/my-shop"
Sleep 300ms
Enter
Sleep 2s
Enter
Sleep 8s
Type "cd /tmp/my-shop && ls"
Enter
Sleep 3s
