// Shared by eslint.config.js and eslint-rules.test.ts so the tested rules are the shipped rules.
import boundaries from 'eslint-plugin-boundaries'
import tseslint from 'typescript-eslint'

const WHERE = 'Put code in src/app, src/components/<feature>, src/server/<feature>, src/schemas or src/lib.'
const COMPONENTS = 'src/components may import only *-actions.ts from src/server, and nothing from src/server/db. Read data in page.tsx and pass it in as props; put shared types in src/schemas.'
const REPOSITORY = 'A *-repository.ts is called only by a service of its own feature (*-service.ts). Call that service instead.'
const APP = 'From src/server, src/app may import only *-service.ts, *-actions.ts and src/server/auth, not a repository or src/server/db. Call a service.'

const ACTION = 'From src/server, an *-actions.ts may import only *-service.ts, other *-actions.ts and src/server/auth, not a repository or src/server/db. Call a service: it checks permission.'
const DATABASE = 'Only a *-repository.ts and src/server/auth may import src/server/db. Put the query in a *-repository.ts and call it through the *-service.ts of its feature.'

const el = (type, captured) => ({ element: { type, ...(captured && { captured }) } })
const file = (categories) => ({ file: { categories } })
const database = el('server', { feature: 'db' })
const EXT = '{js,jsx,mjs,cjs,ts,tsx,mts,cts}'
const CODE = `src/**/*.${EXT}`
const TESTS = `src/**/*.test.${EXT}`

export const boundariesConfig = {
  files: [CODE],
  ignores: [TESTS, 'src/test/**'],
  languageOptions: { parser: tseslint.parser },
  plugins: { boundaries },
  settings: {
    'import/resolver': { typescript: { alwaysTryTypes: true } },
    'boundaries/elements': [
      { type: 'app', pattern: 'src/app' },
      { type: 'components', pattern: 'src/components/*' },
      { type: 'server', pattern: 'src/server/*', capture: ['feature'] },
      { type: 'schemas', pattern: 'src/schemas' },
      { type: 'lib', pattern: 'src/lib' },
    ],
    'boundaries/files': [
      { category: 'entry', pattern: `**/src/*.${EXT}` }, // proxy.ts and instrumentation.ts, next to app
      { category: 'config', pattern: `**/*.config.${EXT}` }, // sentry.server.config.ts, loaded by instrumentation.ts
      { category: 'asset', pattern: '**/*.{css,scss,sass,json,md,txt,svg,png,jpg,jpeg,gif,webp,avif,ico,woff,woff2}' },
      { category: 'test', pattern: `**/*.test.${EXT}` },
      { category: 'actions', pattern: `**/src/server/**/*-actions.${EXT}` },
      { category: 'service', pattern: `**/src/server/**/*-service.${EXT}` },
      { category: 'repository', pattern: `**/src/server/**/*-repository.${EXT}` },
    ],
  },
  rules: {
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        checkInternals: true, // an action and the repository beside it are in the same folder
        checkUnknownLocals: true,
        message: `This import is not allowed: {{from.file.path}} must not import {{dependency.source}}. ${WHERE}`,
        // The last policy that matches wins, so an allow by file name is followed by the ban on src/server/db.
        policies: [
          { allow: { to: file('asset') } },
          { disallow: { to: el('server') } },
          { from: file('entry'), allow: { to: [file('entry'), file('config')] } },
          { from: [el('app'), file('entry')], allow: { to: [el('app'), el('components'), el('schemas'), el('lib')] } },
          { from: el('components'), allow: { to: [el('components'), el('schemas'), el('lib')] } },
          { from: el('server'), allow: { to: [el('server'), el('schemas'), el('lib')] } },
          { from: el('schemas'), allow: { to: [el('schemas'), el('lib')] } },
          { from: el('lib'), allow: { to: el('lib') } },
          { from: el('components'), disallow: { to: el('server') }, message: COMPONENTS },
          { from: el('components'), allow: { to: file('actions') } },
          { from: el('components'), disallow: { to: database }, message: COMPONENTS },
          { from: [el('app'), file('entry')], disallow: { to: el('server') }, message: APP },
          { from: [el('app'), file('entry')], allow: { to: [file('service'), file('actions'), el('server', { feature: 'auth' })] } },
          { from: [el('app'), file('entry')], disallow: { to: [file('repository'), database] }, message: APP },
          { from: el('server'), disallow: { to: database }, message: DATABASE },
          { from: [file('repository'), el('server', { feature: 'auth' }), database], allow: { to: database } },
          { from: el('server'), disallow: { to: file('repository') }, message: REPOSITORY },
          { from: file('service'), allow: { to: { ...el('server', { feature: '{{from.element.captured.feature}}' }), ...file('repository') } } },
          { from: file('service'), disallow: { to: database }, message: DATABASE },
          { from: file('actions'), disallow: { to: el('server') }, message: ACTION },
          { from: file('actions'), allow: { to: [file('service'), file('actions'), el('server', { feature: 'auth' })] } },
          { from: file('actions'), disallow: { to: [file('repository'), database] }, message: ACTION },
          { disallow: { to: file('test') }, message: 'Do not import a test file: these rules do not check what it imports.' },
        ],
      },
    ],
  },
}

const USE_SERVER = "ExpressionStatement[directive='use server']"
const noUseServer = { selector: USE_SERVER, message: "Write 'use server' only at the top of src/server/<feature>/<name>-actions.ts." }
const serverOnly = { selector: "Program:not(:has(> ImportDeclaration[source.value='server-only']))", message: "Start every file in src/server with import 'server-only', so the build stops browser code that imports it." }
const useServer = { selector: `Program:not(:has(> ${USE_SERVER}))`, message: "Start an *-actions.ts file with 'use server'." }
const ACTIONS = `src/server/**/*-actions.${EXT}`

export const serverFiles = [
  { files: [CODE], ignores: ['src/server/**'], rules: { 'no-restricted-syntax': ['error', noUseServer] } },
  { files: [`src/server/**/*.${EXT}`], ignores: [ACTIONS, TESTS], rules: { 'no-restricted-syntax': ['error', noUseServer, serverOnly] } },
  { files: [ACTIONS], rules: { 'no-restricted-syntax': ['error', useServer, serverOnly] } },
]

// boundaries cannot say where to put a file in a folder it does not know, so this does. It comes after serverFiles.
export const knownFolders = {
  files: [CODE],
  ignores: [`src/*.${EXT}`,'src/{app,schemas,lib,test}/**', 'src/{components,server}/*/**'],
  languageOptions: { parser: tseslint.parser },
  rules: { 'no-restricted-syntax': ['error', { selector: 'Program', message: `This folder is not part of the structure. ${WHERE}` }] },
}

// no-warning-comments cannot take a custom message; the lint script prints how to fix it.
export const todoRule = {
  'no-warning-comments': ['error', { terms: ['todo', 'fixme'], location: 'anywhere' }],
}
