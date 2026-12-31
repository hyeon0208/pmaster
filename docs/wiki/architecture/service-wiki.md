---
description: 서비스 위키의 뼈대: 문서마다의 자리, 목차를 만들고 옮기는 법, 문서 검사가 보는 것, 검사를 켜는 표시, 주제 문서를 옮길 때의 검사
paths:
  - scripts/lib/docs-index.mjs
---
# 서비스 위키의 뼈대

사람과 AI는 서비스에 관한 것을 `docs/wiki/`에서 찾는다. 주제마다 페이지가 하나이고, 목차 하나(`docs/wiki/index.md`)가 모두 싣는다. 자리, 목차, 검사는 `scripts/lib/docs-index.mjs` 한 파일이 정하고 문서 검사, [문서 guard](docs-guard.md), [위키 점검](wiki-check.md), 설치 코드가 이것을 쓴다. 페이지를 쓰는 규칙은 `docs/wiki/README.md`에 있다. 묻고 채우는 법은 [위키에 묻고 채우기](wiki-filing.md), 왜 이렇게 했는지는 [결정](../decisions/service-wiki.md)과 [0030](../../adr/0030-wiki-by-kind-of-page.md)에 있다.

```mermaid
flowchart LR
  P["docs/wiki/종류/페이지.md"] --> I["docs/wiki/index.md (writeIndex)"]
  T["docs/topics/ (남은 것이 있으면)"] --> I
  R["docs/adr/ 결정 기록"] --> I
  I --> Q[질문에 답]
  P -->|paths가 맞으면| G["코드를 고치기 전에 읽게 막음 (문서 guard)"]
  P --> C["check:docs"]
  I --> C
```

## 문서의 자리

| 자리 | 무엇 | 한 줄 설명(`description`) | `paths` |
|---|---|---|---|
| `docs/wiki/<종류>/<이름>.md`, `docs/wiki/overview.md` | 지금 어떻게 되어 있나 | 문서 언어로 한 줄, 150자까지 | 있을 때만. 적었는데 읽을 수 없으면 실패 |
| `docs/adr/NNNN-<이름>.md` | 왜 골랐나 | 영어 "Read when …" | 쓰지 않음 |
| `docs/topics/<이름>.md` | 아직 위키로 옮기지 않은 주제 문서 | 영어 "Read when …" | 꼭 있어야 함 |
| `docs/raw/` | 사람이 준 문서의 원본. git이 무시함 | | |
| `docs/pmaster/` | pmaster를 쓰는 법. 서비스 위키와 따로이고 목차에 싣지 않음([0061](../../adr/0061-usage-docs-apart-from-the-service-wiki.md)) | | |

- 종류는 `policy`, `features`, `screens`, `architecture`, `operations`, `decisions`, `lessons` 일곱이다(`WIKI_KINDS`). 그 아래에 폴더를 더 두지 않는다. 빈 종류의 폴더는 만들지 않는다: git은 빈 폴더를 담지 않고, 목차가 일곱 종류를 모두 보여 준다.
- 승인된 정책은 `product/PRODUCT.md`에 있고 `policy/`는 이유, 예외, 바뀐 기록이다. 둘이 다르면 `PRODUCT.md`가 맞다.
- 설명의 언어는 글자로 판정한다: 한국어는 한글, 중국어는 한자, 영어는 로마자가 하나라도 있으면 된다. 제품 이름이 섞인 설명은 통과한다.
- `docs/wiki/`의 폴더는 이름과 상관없이 모두 읽는다. `build`나 `dist`라는 폴더에 둔 페이지도 자리가 틀렸다고 막는다.
- `docs/wiki/` 바로 아래의 README와 목차만 페이지로 세지 않는다. 종류 폴더 안의 `README.md`는 이름이 틀린 페이지로 막히고, `index.md`는 보통 페이지로 센다.
- 설명이 150자까지인 까닭: `paths`가 있는 페이지의 설명은 세션마다 보인다. 읽을 수 없는 `paths`를 막는 까닭: 그대로 두면 읽기 강제가 소리 없이 사라진다.

## 목차

- `writeIndex`가 만들고 옮기는 한 곳이다. `npm run docs:index`, AI가 문서를 쓴 뒤의 hook, 업데이트가 모두 이것을 쓴다. 새 프로젝트, 연결, 업데이트의 미리보기는 파일을 쓰기 전에 목차의 글이 있어야 해서 `indexText`를 바로 부른다. 손으로 고치지 않는다. 두 브랜치가 함께 페이지를 더해 겹치면 다시 만들어 푼다.
- 종류마다 제목이 하나 있고 페이지가 없으면 "아직 없음"으로 나온다. 결정 기록이 그 뒤에 나온다. 주제 문서의 표는 남은 것이 있을 때만 나온다.
- 끝의 표는 정책, 용어집, 화면, 기획이 있는 자리를 폴더 한 줄과 있는지 여부로만 적는다. 기획이나 화면을 하나하나 적거나 진행 상태를 적으면 브랜치마다 목차가 바뀌어 PR끼리 충돌한다. 상태는 물을 때 `TASKS.md`에서 읽는다.
- 그 자리에 무엇이 있는지는 `placeFiles`가 git이 무시하지 않는 파일로 센다. clone(CI)에 없는 파일 때문에 목차가 다르게 나오지 않게 한다. 아직 더하지 않은 새 파일은 센다.
- v2.0.0까지의 목차 `docs/INDEX.md`는 pmaster 표시가 있을 때만 지운다. 프로젝트가 직접 만든 `docs/index.md`나 `docs/wiki/index.md`가 있으면 만들지 않고 이유를 말한다(`indexBlocker`): 목차가 둘이면 어디를 볼지 헷갈린다. 새로 연결할 때 이런 목차나 자기 `docs/wiki/`, `docs/topics/`, `docs/adr/`가 있으면 자기 문서를 쓰는 프로젝트로 보고 위키 틀과 문서 검사를 넣지 않는다([기존 프로젝트에 연결하기](adopt.md)).

## 켜는 표시

문서 검사와 문서 guard는 `docsOn`이 참일 때만 듣는다. 새 목차, 옛 목차, `docs/wiki/README.md`, `docs/topics/README.md` 가운데 하나에라도 pmaster 표시(`INDEX_MARK`, `GUIDE_MARK`)가 있으면 참이다. 하나만 보면 옮기는 도중에 검사가 꺼진다. 파일 이름은 대소문자까지 같아야 한다. 그래서 자기 문서를 쓰는 연결한 프로젝트의 `docs/`는 검사하거나 막거나 덮어쓰지 않는다.

- 표시가 없는 `docs/wiki/`는 프로젝트의 것이다(`ownWiki`). 폴더와 숨은 파일만 든 진짜 폴더만 임자가 없는 것으로 본다. 업데이트가 이때 하는 일은 [새 버전 가져오기](pmx-update.md)에 있다.
- 표시를 다루는 파일은 하나 더 있다: [작업 끝의 위키 기록](task-end-record.md)은 이 파일에서 아무것도 가져오지 않고 같은 표시를 스스로 적는다. 표시나 자리를 바꾸면 함께 고친다.

## 문서 검사가 보는 것

`npm run check:docs`가 `docErrors`와 `lostPaths`를 부르고, 틀린 것마다 고치는 법을 말한다.

- 페이지의 자리, 파일 이름(영어 소문자와 `-`), 머리말의 꼴, 설명, `description`과 `paths`가 아닌 줄
- 아무 파일에도 맞지 않는 `paths`
- 위키 페이지의 끊어진 링크(규칙은 [위키 점검](wiki-check.md))
- 없거나 낡은 목차, 옛 자리에 남은 목차. 낡았으면 빠진 문서와 지워진 문서의 이름을 말한다
- `docs/`, `product/`, `PLAN.md`의 본문을 가져오는 `CLAUDE.md`: 문서 본문이 모든 세션에 들어간다
- 옮긴 주제 문서의 빠진 `paths`(아래)

머리말은 한 가지 꼴만 읽고 glob도 직접 풀이한다. hook과 검사가 똑같이 읽고, 옛 Node를 쓰는 프로젝트에서도 같게 하려는 것이다.

## 주제 문서를 옮길 때

`lostPaths`는 verify와 같은 기준 커밋의 `docs/topics/`와 지금을 견준다. 없어진 문서의 `paths`가 가리키던 파일은 모두 어느 위키 페이지나, 그 뒤에 주제 문서에 더한 `paths`가 가리켜야 한다. 빠지면 그 코드를 이제 아무것도 읽지 않고 고칠 수 있기 때문이다.

- 글자가 아니라 가리키던 파일로 견준다. 그래서 한 문서를 여러 페이지로 나눠도 된다. 코드가 이미 없어진 줄은 묻지 않는다.
- 다른 주제 문서가 전부터 가리키던 것은 세지 않는다. 그 코드는 문서 둘을 읽게 했던 것이다.
- `check-docs.mjs`는 이 함수가 없는 옛 `docs-index.mjs`를 남긴 프로젝트에서도 돌아야 하므로 있을 때만 부른다.
- [0030](../../adr/0030-wiki-by-kind-of-page.md)의 "결과"에는 빠뜨려도 검사가 실패하지 않는다고 적혀 있다. 그때의 모습이고, T-156부터는 실패한다.

## 한계

- 이미 위키에 있는 페이지에서 `paths`를 지우는 것은 보지 않는다.
- 커밋 하나만 받은 저장소(depth 1)에서는 옮긴 주제 문서를 견주지 못하고 알리지도 않는다.
- `paths`가 읽기를 요구하지 않는 파일(`docs/experts/`를 뺀 `docs/`, `product/`, `TASKS.md`, `.pmaster/`)만 가리키면 아무것도 막지 않는데, 문서 검사는 이것을 알리지 않는다.
- 넓은 `paths`를 가진 페이지가 있으면, 좁은 페이지의 `paths`에서 파일이 빠져도 검사는 실패하지 않는다. 자율 작업은 [실행기 페이지](autonomous-runner.md)의 "어느 파일이 어느 페이지인가" 표를 검토자가 본다.
- git에 더하지 않은 첫 기획이 있는 프로젝트를 연결하면 목차에는 기획이 있다고 나온다. 그 파일을 함께 커밋하지 않으면 clone(CI)의 목차 검사가 실패한다. 연결의 미리 보기가 더하지 않은 파일의 이름을 보여 줄 뿐이고, 그대로 두기로 했다.
- 문서 검사를 나중에 켠 연결 프로젝트를 업데이트가 자기 문서를 쓰는 곳으로 볼 수 있다. 표시 대신 설정 하나로 정하는 것은 하지 않았다(T-156의 범위 밖).

원본: `product/features/service-wiki/`, `product/features/wiki-frame/`, `product/features/wiki-update-checks/`의 기획서(커밋 51a81996)
