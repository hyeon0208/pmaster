# Features Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

A feature keeps one user action together with the state it needs. Its public entry point is `index.ts` only.

```tsx
export function SaveProfileButton({ onSave }: { onSave: () => void }) {
  return <button type="button" onClick={onSave}>Save</button>
}
```

```tsx
it('calls save when the user presses the button', async () => {
  const onSave = vi.fn()
  render(<SaveProfileButton onSave={onSave} />)
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(onSave).toHaveBeenCalledOnce()
})
```
