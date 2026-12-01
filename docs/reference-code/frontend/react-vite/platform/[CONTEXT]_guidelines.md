# Platform Context

브라우저와 외부 SDK 호출은 작은 adapter로 감싼다.

```ts
export function getShareUrl(): string {
  return window.location.href
}
```

feature는 이 adapter만 호출한다.
