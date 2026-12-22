# Instructions for coding agents

- Read ENGINEERING_STANDARDS.md before changing code.
- Preserve the MCP + TypeScript architecture and keep MCP protocol output on stdout only; logs belong on stderr.
- Use Google Sheets as the persistence layer. Never reintroduce PostgreSQL or commit service-account credentials.
- Treat stable IDs as record identifiers; never persist or rely on sheet row numbers.
- Never scrape LinkedIn, bypass access controls, send messages, or perform bulk outreach.
- Treat generated connection messages as drafts requiring user review.
- Use Zod for tool inputs and safe error messages for tool responses.
- Add or update Jest tests for every behavior change. Run npm run typecheck, npm run lint, npm test, and npm run build.
- Never commit or push unless the repository owner explicitly authorizes that specific action.
