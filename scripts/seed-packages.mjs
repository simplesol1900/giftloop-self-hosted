import { spawnSync } from 'node:child_process'
import { NAIRA_PER_PROGRAMME_UNIT } from '../src/lib/naira.ts'
import { packageLadder } from '../src/lib/package-ladder.ts'

const slug = 'reward-packages'
const checkoutTotals = [25_000, 50_000, 100_000, 200_000, 400_000]
const documents = packageLadder.map((code, index) => ({
  data: {
    _order: String(index + 1).padStart(2, '0'),
    name: `Level ${index + 1}`,
    code,
    entryAmount: checkoutTotals[index] / NAIRA_PER_PROGRAMME_UNIT,
    cycleSize: 4,
    cycleReward: 0,
    rejoinAmount: 0,
    maintenanceAmount: 0,
    cashbackAmount: 0,
    upgradeAmount: 0,
    active: true,
  },
}))

function payload(command, input) {
  const child = spawnSync('pnpm', ['exec', 'payload', command, '--input', '-'], {
    input: JSON.stringify({ slug, overrideAccess: true, ...input }),
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'inherit'],
    env: { ...process.env, PAYLOAD_CLI_JSON: '1' },
  })
  if (child.error) throw child.error
  const response = JSON.parse(child.stdout)
  if (child.status !== 0 || response.success !== true || response.result?.errors?.length) {
    throw new Error(`${command} failed: ${response.error?.message ?? JSON.stringify(response.result?.errors ?? [])}`)
  }
  return response.result
}

try {
  const { totalDocs } = payload('countDocuments')
  if (!Number.isSafeInteger(totalDocs) || totalDocs < 0) throw new Error('Invalid package count.')
  if (totalDocs > 0) {
    console.log(`Skipped: ${slug} already contains ${totalDocs} record(s). No records changed.`)
  } else {
    payload('createDocuments', { documents })
    const { docs, totalDocs: created } = payload('findDocuments', {
      limit: 6,
      sort: '_order',
      showHiddenFields: true,
    })
    if (created !== documents.length || documents.some(({ data }, index) =>
      Object.entries(data).some(([field, value]) => docs[index]?.[field] !== value))) {
      throw new Error('Stored packages do not match the seed. Inspect the collection before retrying.')
    }
    console.log(`Created and verified ${created} reward packages. All payout allocations are zero.`)
  }
} catch (error) {
  console.error(`Package seed failed: ${error.message}`)
  process.exitCode = 1
}
