import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import { boundariesConfig, knownFolders, serverFiles, todoRule } from './eslint.rules.js'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { rules: todoRule },
  boundariesConfig,
  ...serverFiles,
  knownFolders,
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'eslint-fixtures/**']),
])
