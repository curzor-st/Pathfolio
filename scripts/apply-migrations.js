import fs from 'node:fs';
import path from 'node:path';
import { env } from '../src/config/env.js';
import { logger } from '../src/config/logger.js';

/**
 * Migration Applicator Script
 * Reads version-controlled SQL files in chronological order and applies them
 * via direct connection or outputs consolidated SQL script.
 */
async function run() {
  const isSeed = process.argv.includes('--seed');
  const migrationsDir = path.resolve('supabase/migrations');
  const seedFile = path.resolve('supabase/seed.sql');

  if (isSeed) {
    logger.info(`Reading seed file from ${seedFile}`);
    if (!fs.existsSync(seedFile)) {
      throw new Error(`Seed file not found at ${seedFile}`);
    }
    const seedSql = fs.readFileSync(seedFile, 'utf8');
    logger.info({ sizeBytes: seedSql.length }, 'Seed SQL file prepared for local development/tests.');
    return;
  }

  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
  logger.info({ migrationCount: files.length }, 'Discovered database migrations:');
  files.forEach((f, idx) => logger.info(`  ${idx + 1}. ${f}`));

  const consolidatedSql = files.map(file => {
    const fullPath = path.join(migrationsDir, file);
    return `-- >>> FILE: ${file} <<<\n` + fs.readFileSync(fullPath, 'utf8') + '\n';
  }).join('\n');

  const outputPath = path.resolve('supabase/consolidated_migration.sql');
  fs.writeFileSync(outputPath, consolidatedSql, 'utf8');
  logger.info({ outputPath }, 'Generated consolidated migration SQL bundle.');
}

run().catch(err => {
  logger.error({ err: err.message }, 'Migration execution failed');
  process.exit(1);
});
