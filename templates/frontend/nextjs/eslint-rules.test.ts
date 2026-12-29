// @vitest-environment node
// Lives outside src/ and is excluded in tsconfig.json so next build does not type check it; vitest still runs it.
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tseslint from 'typescript-eslint'
import { boundariesConfig, knownFolders, todoRule } from './eslint.rules.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '.')

// Without this "@/" would be the src of this package: the resolver looks for tsconfig.json where the process runs.
const fixturePaths = { files: ['**/*.{js,jsx,mjs,ts,tsx}'], languageOptions: { parser: tseslint.parser }, settings: { 'import/resolver': { typescript: { project: path.join(root, 'eslint-fixtures/boundaries/tsconfig.json') } } } }

async function lint(dir: string, file: string) {
  const eslint = new ESLint({
    cwd: path.join(root, 'eslint-fixtures', dir),
    overrideConfigFile: true,
    overrideConfig: [boundariesConfig, fixturePaths, { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser }, rules: todoRule }],
  })
  const [result] = await eslint.lintFiles([file])
  return result.messages
}

// The imports of a file that need not exist: only what it imports is in eslint-fixtures/boundaries.
async function imports(file: string, ...code: string[]) {
  const eslint = new ESLint({ cwd: path.join(root, 'eslint-fixtures', 'boundaries'), overrideConfigFile: true, overrideConfig: [boundariesConfig, fixturePaths, knownFolders] })
  const [result] = await eslint.lintText(code.join('\n'), { filePath: file })
  return result.messages.map((m) => m.message).join('\n')
}

const SERVICE = '@/server/orders/order-service'
const REPOSITORY = '@/server/orders/order-repository'
const ACTIONS = '@/server/orders/order-actions'
const DB = '@/server/db/client'
const waysToImport = (from: string) => [`import { x } from '${from}'`, `import type { X } from '${from}'`, `export { x } from '${from}'`, `const x = import('${from}')`]

describe('sst-components: components take only the actions from the server', () => {
  it.each([SERVICE, REPOSITORY, DB, '@/server/auth/session', '@/server/orders/order-query'])('fails on %s, however it is imported', async (from) => {
    for (const code of waysToImport(from)) expect(await imports('src/components/orders/order-list.tsx', code), code).toContain('*-actions.ts')
  })

  it('fails when lib or schemas import the server, and says so', async () => {
    for (const file of ['src/lib/format-date.ts', 'src/schemas/order-schema.ts']) {
      for (const from of [SERVICE, ACTIONS, '@/server/orders/prices.json']) expect(await imports(file, `import { x } from '${from}'`), `${file}: ${from}`).toContain('must not import')
    }
    expect(await imports('src/server/orders/order-service.ts', "import { x } from './prices.json'")).toBe('')
  })

  it('fails when a component imports a test file, which these rules do not check', async () => {
    expect(await imports('src/components/orders/order-list.tsx', "import { x } from '../../../../../src/components/health/health-status.test'")).toContain('test file')
  })

  it('fails on a file outside the known folders and on importing one, with where to put it', async () => {
    expect(await imports('src/utils/leak.ts', 'export const x = 1')).toContain('src/lib')
    expect(await imports('src/server/leak.ts', 'export const x = 1')).toContain('src/server/<feature>')
    expect(await imports('src/components/orders/order-list.tsx', "import { x } from '@/utils/leak'")).toContain('src/lib')
  })

  it('checks JavaScript files as well', async () => {
    for (const ext of ['js', 'jsx', 'mjs']) expect(await imports(`src/components/orders/order-list.${ext}`, `import { x } from '${SERVICE}'`), ext).toContain('*-actions.ts')
    expect(await imports('src/utils/leak.js', 'export const x = 1')).toContain('src/lib')
  })

  it('passes a picture outside src, and names the file when it stops an import outside the structure', async () => {
    expect(await imports('src/components/ui/logo.tsx', "import logo from '../../../public/logo.svg'")).toBe('')
    expect(await imports('src/components/ui/logo.tsx', "import { x } from '../../../sentry.server.config'")).toContain('../../../sentry.server.config')
  })

  it('passes actions, schemas, lib and components of any feature', async () => {
    const code = [ACTIONS, '@/schemas/order-schema', '@/lib/format-date', '@/lib/browser/share', '@/components/ui/button', '../orders/order-form'].map((from, i) => `import { x as x${i} } from '${from}'`)
    expect(await imports('src/components/cart/cart-summary.tsx', ...code)).toBe('')
  })
})

describe('sst-repository: a repository is called only by the service of its feature', () => {
  it.each([
    ['src/server/orders/order-actions.ts', './order-repository'],
    ['src/server/orders/index.ts', './order-repository'],
    ['src/server/payments/payment-service.ts', REPOSITORY],
    ['src/server/integrations/api-client.ts', REPOSITORY],
    ['src/lib/format-date.ts', REPOSITORY],
    ['src/server/payments/payment-service.ts', '@/server/orders/data/item-repository'],
  ])('fails in %s', async (file, from) => {
    for (const code of waysToImport(from)) expect(await imports(file, code), code).not.toBe('')
    expect(await imports('src/server/payments/payment-service.ts', `import { x } from '${REPOSITORY}'`)).toContain('service of its own feature')
  })

  it('passes in the service of the feature and in tests', async () => {
    expect(await imports('src/server/orders/order-service.ts', "import { x } from './order-repository'")).toBe('')
    expect(await imports('src/server/orders/order-repository.test.ts', "import { x } from './order-repository'")).toBe('')
    expect(await imports('src/server/payments/payment-service.ts', `import { x } from '${SERVICE}'`)).toBe('')
  })
})

describe('sst-app: app goes through a service or an action', () => {
  it.each(['src/app/(app)/orders/page.tsx', 'src/app/api/orders/route.ts', 'src/proxy.ts', 'src/instrumentation.ts'])('fails in %s on a repository, the database and unnamed server files', async (file) => {
    for (const from of [REPOSITORY, DB, '@/server/orders/order-query', '@/server/auth/auth-repository', '@/server/auth/data/user-repository']) {
      for (const code of waysToImport(from)) expect(await imports(file, code), `${from}: ${code}`).toContain('*-service.ts')
    }
  })

  it('passes what instrumentation.ts loads: a file beside it and a config at the root', async () => {
    expect(await imports('src/instrumentation.ts', "const a = import('./instrumentation.node')", "const b = import('../sentry.server.config')")).toBe('')
  })

  it('passes services, actions and server/auth', async () => {
    expect(await imports('src/proxy.ts', "import { x } from '@/server/auth/session'")).toBe('')
    expect(await imports('src/app/api/orders/route.ts', `import { x } from '${SERVICE}'`)).toBe('')
    expect(await lint('boundaries', 'src/app/good.ts')).toEqual([])
  })
})

describe('ats-database: only repositories and server/auth reach the database', () => {
  it.each([
    ['src/server/orders/order-actions.ts', 'Call a service'],
    ['src/server/auth/login-actions.ts', 'Call a service'],
    ['src/server/orders/order-service.ts', '*-repository.ts'],
    ['src/server/auth/auth-service.ts', '*-repository.ts'],
    ['src/server/orders/order-query.ts', '*-repository.ts'],
    ['src/server/integrations/api-client.ts', '*-repository.ts'],
  ])('fails in %s, however it is imported, and says what to do', async (file, said) => {
    for (const code of waysToImport(DB)) expect(await imports(file, code), code).toContain(said)
  })

  // A file in server/db is the database whatever its name says: the rules by file name must not open it again.
  describe.each(['client', 'query-service', 'query-actions', 'query-repository'])('server/db/%s', (name) => {
    it.each([
      ['src/server/orders/order-actions.ts', 'Call a service'],
      ['src/server/auth/login-actions.ts', 'Call a service'],
      ['src/server/db/other-actions.ts', 'Call a service'],
      ['src/server/orders/order-service.ts', '-repository.ts'],
      ['src/server/auth/auth-service.ts', '-repository.ts'],
      ['src/server/db/other-service.ts', '-repository.ts'],
      ['src/server/orders/order-query.ts', '-repository.ts'],
      ['src/server/integrations/api-client.ts', '-repository.ts'],
      ['src/app/api/orders/route.ts', 'Call a service'],
      ['src/app/(app)/orders/page.tsx', 'Call a service'],
      ['src/proxy.ts', 'Call a service'],
      ['src/components/orders/order-list.tsx', 'src/server/db'],
    ])('fails in %s', async (file, said) => {
      for (const code of waysToImport(`@/server/db/${name}`)) expect(await imports(file, code), code).toContain(said)
    })
  })

  it('tells a file that is not an action to go through the service as well, or it breaks the repository rule next', async () => {
    expect(await imports('src/server/orders/order-query.ts', `import { x } from '${DB}'`)).toContain('*-service.ts')
  })

  it.each([
    'src/server/orders/order-repository.ts',
    'src/server/orders/data/item-repository.ts',
    'src/server/auth/session.ts',
    'src/server/auth/auth-repository.ts',
    'src/server/db/client.ts',
    'src/server/orders/order-service.test.ts',
  ])('passes in %s', async (file) => {
    expect(await imports(file, "import { x } from '@/server/db/schema'")).toBe('')
  })
})

describe('ats-actions: an action takes from the server only what route.ts may', () => {
  it.each(['@/server/integrations/api-client', './order-query', './order-repository', '@/server/auth/auth-repository', './prices.json'])('fails on %s, however it is imported', async (from) => {
    for (const code of waysToImport(from)) expect(await imports('src/server/orders/order-actions.ts', code), code).toContain('Call a service')
  })

  it('passes services, other actions, server/auth, schemas and lib', async () => {
    const code = ['./order-service', '@/server/auth/auth-service', '@/server/auth/session', '@/schemas/order-schema', '@/lib/format-date'].map((from, i) => `import { x as x${i} } from '${from}'`)
    expect(await imports('src/server/orders/order-actions.ts', ...code)).toBe('')
    expect(await imports('src/server/payments/payment-actions.ts', `import { x } from '${ACTIONS}'`)).toBe('')
  })

  it('leaves the services free to call another server', async () => {
    expect(await imports('src/server/orders/order-service.ts', "import { x } from '@/server/integrations/api-client'")).toBe('')
  })
})

describe('TODO rule', () => {
  it('fails on TODO and FIXME comments only', async () => {
    const messages = await lint('todo', 'bad.ts')
    expect(messages.filter((m) => m.ruleId === 'no-warning-comments')).toHaveLength(2)
  })
})
