/**
 * Release packaging: writes dist/dsh-reminder-<version>.tgz with npm pack and
 * an identical dist/dsh-reminder.tgz — the fixed name the README's
 * releases/latest/download link points at. Run through `npm run pack`, which
 * typechecks, builds and tests first.
 */
import { execSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs'

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'))
rmSync('dist', { recursive: true, force: true })
mkdirSync('dist')
execSync('npm pack --pack-destination dist', { stdio: 'inherit' })
copyFileSync(`dist/${name}-${version}.tgz`, `dist/${name}.tgz`)
console.log(`[pack] dist/${name}-${version}.tgz and dist/${name}.tgz`)
