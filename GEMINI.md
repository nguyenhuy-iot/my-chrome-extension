# Project Conventions & Workflows

- Code Modification Standard: After any code modification, you MUST run TypeScript checks (`npx tsc --noEmit`), linting (`npx eslint .`), and formatting (`npx prettier --check .`) to ensure structural and stylistic compliance.
- Implementation Planning: Before making any code changes, you MUST update the `.ai/plan.md` file, outlining the steps. As you work, you must update this file to track progress (e.g., ticking off completed tasks).
- Troubleshooting: You MUST document all encountered errors, their solutions, and relevant best practices in [docs/troubleshooting.md](./docs/troubleshooting.md) to facilitate team learning and speed up future debugging.
