import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: {
        ...globals.browser,
        __QBANK_BANK_CACHE_VERSION__: 'readonly',
        __QBANK_AI_EXPLANATION_FILES__: 'readonly',
        __QBANK_BANK_UPDATE_TIMES__: 'readonly',
      },
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      // 大写开头的解构参数（如 {icon:Icon}）会在 JSX 里作为组件使用，与变量、数组解构保持同一条约定。
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', destructuredArrayIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^[A-Z_]' }],
      // 保留关键 Hooks 规则（rules-of-hooks、exhaustive-deps、purity 等）；
      // react-hooks v7 新增的 React Compiler 启发式规则在现有存量代码上产生大量误报，先降级为 warn 以便渐进收敛。
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/refs': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    files: ['tests/**/*.{js,jsx,mjs}'],
    rules: {
      'react-refresh/only-export-components': 'off',
      'react-hooks/immutability': 'off',
    },
  },
])
