import { useState, type FormEvent } from 'react'
import { postJson } from '../../shared/api/client'
import type { components } from '../../shared/api/schema'

type Item = components['schemas']['ItemResponse']

export function CreateItemForm() {
  const [name, setName] = useState('')
  const [item, setItem] = useState<Item | null>(null)
  const [error, setError] = useState(false)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(false)
    try {
      setItem(await postJson<Item>('/api/v1/items', { name }))
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <label>
        이름
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <button type="submit" disabled={pending}>
        만들기
      </button>
      {error && <p role="alert">만들지 못했습니다. 이름을 확인해 주세요.</p>}
      {item && <p>{`#${item.id} ${item.name}`}</p>}
    </form>
  )
}
