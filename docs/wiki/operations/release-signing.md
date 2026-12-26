---
description: pmaster 릴리스에 서명하는 열쇠를 만들고 등록하고 바꾸는 법, 서명한 태그를 다는 명령
paths:
  - scripts/lib/update/allowed_signers
  - scripts/lib/update/signature.mjs
---
# 릴리스 서명 열쇠 (사람)

서명 확인은 열쇠가 든 릴리스를 설치한 **다음** 업데이트부터 듣는다. 그래서 pmx-update가 든 첫 릴리스를 태그하기 전에 등록한다.

1. 열쇠 둘(쓰는 것, 예비)을 만든다: `ssh-keygen -t ed25519 -C pmaster-release -f <저장소 밖 경로>`. 비밀 열쇠는 저장소에 넣지 않는다.
2. 두 공개 열쇠를 `scripts/lib/update/allowed_signers`에 한 줄씩 더한다: `release@pmaster ssh-ed25519 AAAA…`.
3. 릴리스는 `git -c gpg.format=ssh -c user.signingkey=<비밀 열쇠> tag -s <버전> -m <버전>`으로 태그한다. 확인: `git -c gpg.ssh.allowedSignersFile=scripts/lib/update/allowed_signers verify-tag <버전>`.
4. 열쇠를 바꿀 때는 새 열쇠를 더한 릴리스를 옛 열쇠로 서명해 먼저 낸다. 등록된 열쇠를 모두 잃으면, 그 열쇠만 가진 프로젝트는 새로 받은 pmaster 클론에서 `scripts/pmx-update --project <경로>`로만 업데이트할 수 있다(클론의 목록으로 확인).

업데이트가 서명을 어떻게 확인하는지는 [새 버전 가져오기의 안전장치](../architecture/pmx-update-safety.md), 왜 이렇게 했는지는 [0012](../../adr/0012-release-tags-signed-by-registered-key.md)에 있다.

원본: `docs/topics/pmx-update.md`(서명 열쇠. 2026-12-26에 옮김)
