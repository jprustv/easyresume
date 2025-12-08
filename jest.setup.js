// Ensure a dummy GEMINI_API_KEY is set in the test environment so modules that
// check for the environment variable do not throw during imports.
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'test-token-for-ci';
