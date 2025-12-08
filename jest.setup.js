// Load `.env.test` if present, so devs can store a GEMINI_API_KEY for e2e tests.
const fs = require('fs');
const path = require('path');
let loaded = false;
if (fs.existsSync('.env.test')) {
		// eslint-disable-next-line @typescript-eslint/no-var-requires
		require('dotenv').config({ path: '.env.test', override: true });
	loaded = true;
}

// Ensure a dummy GEMINI_API_KEY is set in the test environment so modules that
// check for the environment variable do not throw during imports.
// NOTE: For E2E tests the code will check for a real key and throw if the
// token is not set or is the dummy value. This allows normal unit tests to run
// without a real key while preventing E2E from silently skipping.
// After attempting to load .env.test, print basic masked info for debugging
const gemKey = process.env.GEMINI_API_KEY;
if (loaded) {
	const envPath = path.resolve('.env.test');
	try {
		const fileContent = fs.readFileSync(envPath, 'utf8');
		const match = fileContent.match(/GEMINI_API_KEY=(.*)/);
		if (match) {
			const v = match[1].trim();
			const short = v.length > 8 ? v.slice(0, 4) + '...' + v.slice(-4) : '***';
			console.log(`Jest: loaded .env.test from ${envPath}; GEMINI_API_KEY (masked): ${short}`);
		} else {
			console.log(`Jest: loaded .env.test from ${envPath}; no GEMINI_API_KEY found inside.`);
		}
	} catch (e) {
		console.log(`Jest: failed to read .env.test at ${envPath}: ${e?.message || e}`);
	}
}
if (gemKey) {
	const k = String(gemKey);
	const masked = k.length > 8 ? k.slice(0, 4) + '...' + k.slice(-4) : '***';
	console.log(`Jest: GEMINI_API_KEY from environment (masked): ${masked}`);
}
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'test-token-for-ci';
