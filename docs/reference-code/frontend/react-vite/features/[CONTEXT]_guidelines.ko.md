# Features Context
<!-- updated: 2026-12-08 -->

언어: [English](%5BCONTEXT%5D_guidelines.md) | 한국어

feature는 사용자 행동 하나와 필요한 상태를 함께 둔다. 공개 진입점은 `index.ts`로 제한한다.

```tsx
export function SaveProfileButton({ onSave }: { onSave: () => void }) {
  return <button type="button" onClick={onSave}>저장</button>
}
```

```tsx
it('calls save when the user presses the button', async () => {
  const onSave = vi.fn()
  render(<SaveProfileButton onSave={onSave} />)
  await userEvent.click(screen.getByRole('button', { name: '저장' }))
  expect(onSave).toHaveBeenCalledOnce()
})
```
