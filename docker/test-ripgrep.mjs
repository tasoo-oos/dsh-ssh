import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { constants } from 'node:fs'
import { isAbsolute } from 'node:path'
import { pathToFileURL } from 'node:url'

const { spawnRipgrep } = await import(pathToFileURL(process.argv[2]))
const signal = new AbortController().signal
const handle = {}
let captured
const subprocess = { spawn(spec) { captured = spec; return handle } }

for (const argv of [['--files', '--glob=*.ts'], ['--json', '--regexp=fixture']]) {
  const spec = { argv, cwd: '/ssh/workspace directory', signal }
  process.env.DSH_SSH_RIPGREP = '1'
  assert.equal(await spawnRipgrep(subprocess, spec), handle)
  assert.deepEqual(captured, { ...spec, argv: ['rg', '--no-config', ...argv] })

  delete process.env.DSH_SSH_RIPGREP
  assert.equal(await spawnRipgrep(subprocess, spec), handle)
  const [bundled] = captured.argv
  assert.ok(isAbsolute(bundled))
  await access(bundled, constants.X_OK)
  assert.deepEqual(captured, { ...spec, argv: [bundled, '--no-config', ...argv] })
}
