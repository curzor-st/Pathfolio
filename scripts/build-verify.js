import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

console.log('--- Verifying Digital Student Portfolio Platform Production Assets ---');

const requiredFiles = [
  'public/index.html',
  'public/css/style.css',
  'public/js/app.js',
  'public/js/components/AchievementCards.js',
  'public/js/components/AchievementForms.js',
  'public/js/components/CertificateForm.js',
  'public/js/components/ConfirmDialog.js',
  'public/js/components/ProjectCard.js',
  'public/js/components/ProjectForm.js',
  'public/js/components/SkillForm.js',
  'public/js/components/SkillList.js',
  'src/server.js',
  'src/app.js',
  '.env.example',
  'supabase/consolidated_migration.sql',
];

let hasErrors = false;

// 1. Verify existence of critical files
for (const file of requiredFiles) {
  const filePath = path.resolve(process.cwd(), file);
  if (!fs.existsSync(filePath)) {
    console.error(`[FAIL] Missing required asset: ${file}`);
    hasErrors = true;
  } else {
    console.log(`[PASS] Verified asset: ${file}`);
  }
}

// 2. Syntax validation for backend JavaScript entry points
const jsFilesToCheck = [
  'src/server.js',
  'src/app.js',
  'src/config/env.js',
  'src/config/supabase.js',
  'src/config/mongodb.js',
  'src/middleware/mongoSanitize.js',
];

for (const jsFile of jsFilesToCheck) {
  try {
    execSync(`node --check ${jsFile}`, { stdio: 'pipe' });
    console.log(`[PASS] Syntax check passed: ${jsFile}`);
  } catch (err) {
    console.error(`[FAIL] Syntax check error in ${jsFile}:`, err.message);
    hasErrors = true;
  }
}

if (hasErrors) {
  console.error('\nProduction asset build verification failed.');
  process.exit(1);
} else {
  console.log('\nAll production assets and syntax verifications passed successfully!');
  process.exit(0);
}
