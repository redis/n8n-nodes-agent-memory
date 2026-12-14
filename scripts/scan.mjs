// Runs the scanner that n8n's reviewers run on a community package, against
// the local build, and fails on lint warnings too. The scanner itself passes a
// package that has warnings, but the reviewers send each warning back.
//
// It uses the latest scanner on purpose: n8n adds rules to it before they reach
// the `@n8n/node-cli` linter that `npm run lint` uses.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'n8n-scan-'));
const reportFile = join(dir, 'report.json');

try {
	const scan = spawnSync(
		'npx',
		['--yes', '@n8n/scan-community-package@latest', '.', '--output', reportFile],
		{ stdio: 'inherit', shell: process.platform === 'win32' },
	);
	if (scan.status !== 0) {
		process.exitCode = scan.status ?? 1;
	} else {
		const { warnings } = JSON.parse(readFileSync(reportFile, 'utf8'));
		if (warnings.length > 0) {
			console.error(
				`\n❌ The scan found ${warnings.length} lint warning(s). n8n's review rejects them.`,
			);
			process.exitCode = 1;
		}
	}
} finally {
	rmSync(dir, { recursive: true, force: true });
}
