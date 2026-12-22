# AI Job Search Assistant

An MCP-powered job-search and professional-networking assistant built with Node.js, strict TypeScript, Google Sheets API and Jest.

## Features

- `setup_job_tracker`: creates Jobs, Companies, Recruiters, Interactions and Profile tabs, headers and dropdowns without overwriting existing data.
- `add_job`, `search_jobs`, `update_job_status`, `get_job_dashboard`: track applications and preserve the original `application_link`.
- `add_recruiter`, `update_contact_status`, `log_interaction`, `get_follow_ups`: track networking and follow-ups.
- `get_my_profile`, `analyze_contact`, `generate_connection_message`, `save_contact_note`: retain Phase 1 profile and networking features.

## Requirements

- Node.js 22+
- npm 10+
- Google Cloud service account with Google Sheets API enabled

## Setup

1. Install dependencies and create your local environment file:

   ```bash
   npm install
   cp .env.example .env
   ```

2. Create a Google Cloud service account and enable the Google Sheets API.
3. Download its JSON key and save it locally as `credentials/google-service-account.json`. Never commit or share this file.
4. Share your spreadsheet with the service-account email as **Editor**.
5. Set these values in `.env`:

   ```dotenv
   GOOGLE_SPREADSHEET_ID=your_spreadsheet_id
   GOOGLE_SERVICE_ACCOUNT_KEY_FILE=./credentials/google-service-account.json
   ```

6. Run the quality checks:

   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

7. Start the MCP server and call `setup_job_tracker` once to create the tabs and dropdowns.

The application creates these tabs:

- **Jobs**: job details, original application URL, status, priority, dates and notes.
- **Companies**: company details.
- **Recruiters**: recruiter details and connection status.
- **Interactions**: messages, calls, notes and follow-up tracking.
- **Profile**: key/value profile fields for future extensions.

Jobs statuses: Saved, Applied, Screening, Interview, Offer, Rejected, Withdrawn.
Priorities: High, Medium, Low.

## MCP client configuration

Configure your MCP client to launch `dist/index.js` with environment variables `GOOGLE_SPREADSHEET_ID` and `GOOGLE_SERVICE_ACCOUNT_KEY_FILE`. The server uses stdio transport and writes logs to stderr; it opens no TCP port.

## Quality gates

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

GitHub Actions runs typecheck, lint, tests and build.

## Safety and scope

The assistant does not scrape LinkedIn, send messages or automate bulk outreach. Analyze only user-supplied public profile information. Networking messages are drafts for you to review and send.

See `ENGINEERING_STANDARDS.md` and `AGENTS.md` before contributing.
