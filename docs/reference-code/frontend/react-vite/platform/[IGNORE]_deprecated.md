# Platform Ignore

feature에서 외부 SDK를 직접 호출하지 않는다.

```ts
window.navigator.share({ url })
```

platform adapter가 지원 여부와 실패를 한 곳에서 처리한다.
