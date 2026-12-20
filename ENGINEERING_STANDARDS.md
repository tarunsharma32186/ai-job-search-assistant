# Engineering Standards

This repository follows the project's 13 mandatory engineering standards:

1. Use descriptive, consistent naming.
2. Keep functions focused; document exported/public functions with JSDoc.
3. Apply SOLID and clean-code principles without unnecessary abstractions.
4. Separate domain, application, infrastructure, persistence and transport concerns.
5. Use strict TypeScript; avoid any and validate external inputs.
6. Centralize safe error handling and use structured logs on stderr.
7. Add unit, integration and regression tests for meaningful behavior.
8. Apply security-first practices: parameterized SQL, least privilege, no committed secrets.
9. Use versioned PostgreSQL migrations and transactions for multi-step writes.
10. Use reviewable branches and small, descriptive commits; never commit without owner approval.
11. Consider bounded concurrency, indexes, timeouts and resource cleanup.
12. Validate environment configuration at startup; keep secrets in environment variables.
13. Require typecheck, lint, tests and build in CI quality gates.

## Change workflow
Understand the requirement, propose the design, implement the smallest maintainable change, add tests, run all quality checks, review the diff, then wait for explicit owner approval before committing or pushing.

## Preferred testing stack
Use Jest for unit, integration and regression tests. Use ts-jest to execute TypeScript tests in this ESM project.
