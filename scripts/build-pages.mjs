import { execSync } from 'node:child_process'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const base = process.env.PAGES_BASE || '/quiz-system/'
const outDir = resolve(root, 'docs')

execSync(`npx vite build --base=${base} --outDir docs`, { cwd: root, stdio: 'inherit' })

const routes = ['quizzes', 'generator', 'about']
const indexFile = resolve(outDir, 'index.html')
copyFileSync(indexFile, resolve(outDir, '404.html'))
writeFileSync(resolve(outDir, '.nojekyll'), '')

for (const route of routes) {
  const target = resolve(outDir, route, 'index.html')
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(indexFile, target)
}

console.log(`\nGitHub Pages 构建完成：docs/（base: ${base}，预生成 ${routes.length + 1} 个路由入口）`)
