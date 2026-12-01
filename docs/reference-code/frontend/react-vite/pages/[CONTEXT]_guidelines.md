# Pages Context

페이지는 라우트 단위 조합만 담당한다.

```tsx
export function ProfilePage() {
  return <ProfileFeature />
}
```

페이지에서 HTTP 호출, 계산 규칙, 다른 feature 내부 파일 접근을 만들지 않는다.
