// @vitest-environment node
// Lives outside src/ and is excluded in tsconfig.json so next build does not type check it; vitest still runs it.
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tseslint from 'typescript-eslint'
import { boundariesConfig, todoRule } from './eslint.rules.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '.')

async function lint(dir: string, file: string) {
  const eslint = new ESLint({
    cwd: path.join(root, 'eslint-fixtures', dir),
    overrideConfigFile: true,
    overrideConfig: [boundariesConfig, { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser }, rules: todoRule }],
  })
  const [result] = await eslint.lintFiles([file])
  return result.messages
}

describe('boundaries rule', () => {
  it('fails when shared imports features, with how to fix', async () => {
    const messages = await lint('boundaries', 'src/shared/bad-upward.ts')
    expect(messages.map((m) => m.ruleId)).toContain('boundaries/dependencies')
    expect(messages[0].message).toContain('Allowed direction')
  })

  it('fails on a deep import into another feature', async () => {
    const messages = await lint('boundaries', 'src/features/order/bad-deep.ts')
    expect(messages.map((m) => m.ruleId)).toContain('boundaries/dependencies')
    expect(messages[0].message).toContain('index.ts')
  })

  it('passes allowed directions', async () => {
    expect(await lint('boundaries', 'src/app/good.ts')).toEqual([])
    expect(await lint('boundaries', 'src/platform/good.ts')).toEqual([])
  })
})

describe('TODO rule', () => {
  it('fails on TODO and FIXME comments only', async () => {
    const messages = await lint('todo', 'bad.ts')
    expect(messages.filter((m) => m.ruleId === 'no-warning-comments')).toHaveLength(2)
  })
})
