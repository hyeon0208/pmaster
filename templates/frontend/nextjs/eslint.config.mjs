import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import { boundariesConfig, todoRule } from './eslint.rules.js'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { rules: todoRule },
  boundariesConfig,
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'eslint-fixtures/**']),
])
