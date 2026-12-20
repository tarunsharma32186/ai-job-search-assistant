# AI Job Search Assistant

An MCP-powered job-search and professional-networking assistant built with Node.js, TypeScript, PostgreSQL and Jest.

## Features

- `get_my_profile`: returns the configured career profile and job-search preferences.
- `analyze_contact`: analyzes public profile information supplied by you.
- `generate_connection_message`: creates a draft only; it never sends messages.
- `save_contact_note`: persists notes to PostgreSQL when configured, otherwise clearly returns an unsaved draft.

## Requirements

- Node.js 22+
- npm 10+
- PostgreSQL 14+ (optional until persistence is used)

## Setup

```bash
npm install
cp .env.example .env
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

The project uses Jest with native ECMAScript modules. Run tests using `npm test` rather than invoking Jest directly.

## PostgreSQL setup

Set `DATABASE_URL` in `.env`, then apply the migration:

```bash
psql "$DATABASE_URL" -f src/persistence/migrations/001_create_contact_notes.sql
```

Migrations are intentionally applied explicitly and are not run automatically by the application.

## MCP client configuration

Build the project, then configure your MCP client to launch the compiled entry point using Node.js. Example Claude Desktop configuration (replace the path and database URL):

```json
{
  "mcpServers": {
    "ai-job-search-assistant": {
      "command": "node",
      "args": ["/absolute/path/to/ai-job-search-assistant/dist/index.js"],
      "env": { "DATABASE_URL": "postgresql://..." }
    }
  }
}
```

The server currently uses stdio transport. It does not open a TCP port. Logs are written to stderr so they do not corrupt MCP protocol messages on stdout.

## Jest commands

```bash
npm test
npm run test:watch
npm run test:coverage
```

## Quality gates

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

GitHub Actions runs typecheck, lint and tests for pushes and pull requests, then builds on pushes after validation passes.

## Safety and scope

This project does not scrape LinkedIn, bypass access controls, send messages, or automate bulk outreach. Analyze only user-supplied public profile information or data obtained through permitted sources. Networking messages are drafts for the user to review and send.

See `ENGINEERING_STANDARDS.md` and `AGENTS.md` before contributing.
