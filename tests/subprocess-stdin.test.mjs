import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { PassThrough } from 'node:stream'
import { test } from 'node:test'
import { SshSubprocessHandle } from '../src/process.ts'

async function readWithStdinMode(stdin) {
  let command
  const transport = {
    async getRemoteEnvironment() { return { PATH: process.env.PATH } },
    async getClient() {
      return {
        exec(text, _options, callback) {
          command = text
          const channel = new PassThrough()
          channel.stderr = new PassThrough()
          callback(undefined, channel)
          setImmediate(() => channel.emit('close', 0, null))
        },
      }
    },
  }
  const handle = new SshSubprocessHandle(transport, process.cwd(), {
    argv: ['sh', '-c', 'if IFS= read -r input; then printf "%s" "$input"; else printf EOF; fi'],
    stdio: { stdin, stdout: { maxBytes: 1024 }, stderr: { maxBytes: 1024 } },
    graceMs: 100,
  }, process.cwd())
  await handle.done
  return execFileSync('sh', ['-c', command], { encoding: 'utf8', input: 'channel input\n' })
}

test('ignored stdin does not reach a remote command', async () => {
  assert.equal(await readWithStdinMode('ignore'), 'EOF')
})

test('piped stdin remains readable by a remote command', async () => {
  assert.equal(await readWithStdinMode('pipe'), 'channel input')
})
