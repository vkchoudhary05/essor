import 'dotenv/config';
import { ServerStore } from '../store';
import { records } from '../repositories/mysql-record.repository';
import { db, testDatabase } from '../config/database';

const dryRun = process.argv.includes('--dry-run');
const modules = [
  ['users', 'users'], ['organizations', 'organizations'], ['visits', 'visits'], ['capas', 'capas'], ['sessions', 'sessions'], ['certificates', 'certificates'], ['services', 'services'], ['courses', 'courses'], ['enquiries', 'enquiries'], ['auditLogs', 'auditLogs']
] as const;

async function importStore(): Promise<void> {
  if (!(await testDatabase())) throw new Error('MySQL is not reachable. Set DB_HOST, DB_USER, DB_PASSWORD and DB_NAME first.');
  const state = ServerStore.getState();
  let created = 0; let skipped = 0;
  for (const [property, repository] of modules) {
    for (const value of state[property] as any[]) {
      const target = (records as any)[repository];
      if (await target.find(value.id)) { skipped++; continue; }
      if (!dryRun) await target.save(value, { organizationId: value.organizationId, email: value.email || value.actorEmail, status: value.status || value.role });
      created++;
    }
  }
  if (!await records.cms.find('global')) { if (!dryRun) await records.cms.save({ ...state.cms, id: 'global' }); created++; } else skipped++;
  console.log(JSON.stringify({ dryRun, created, skipped, source: 'legacy .data/essor_store.json' }));
}
importStore()
  .catch((error) => { console.error('[legacy-import] failed', error); process.exitCode = 1; })
  .finally(() => db.end());
