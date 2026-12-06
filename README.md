# Computational Intelligence Lab Server

The server provides the REST API for the Computational Intelligence Lab client. It is built with Express and PostgreSQL and includes authentication, research uploads, member and access requests, schedules, announcements, and administrative endpoints.

## Requirements

- Node.js
- npm
- A PostgreSQL database

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root, using `.env.example` as a reference:

   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/cilab
   JWT_SECRET=replace-with-a-long-random-secret
   JWT_EXPIRES_IN=7d
   PORT=8000
   CORS_ORIGIN=http://localhost:3000
   CLIENT_URL=http://localhost:3000
   SMTP_HOST=
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=
   SMTP_PASSWORD=
   MAIL_FROM=
   UPLOADS_DIR=
   ```

   Configure the SMTP values for email verification and password reset. `UPLOADS_DIR` is optional; when unset, uploaded files are stored in the sibling `public_html/uploads` directory.

3. Start the development server:

   ```bash
   npm run dev
   ```

   Or start it without the development watcher:

   ```bash
   npm start
   ```

The API listens on the configured `PORT` (8000 in the example). On startup it initializes the database schema and upload directory. The root endpoint (`/`) returns a server status message.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the server with nodemon |
| `npm start` | Start the server with Node.js |

## Roles and features

Application roles are `USER`, `MEMBER`, and `ADMIN`. They are separate from a user's academic role (such as student or faculty), which is profile information. All API paths below are prefixed with `/api`.

### Public visitors

These features do not require a signed-in account:

- Browse, search, preview, and download published research papers and presentations (`/research`)
- View the public schedule (`/schedule`) and published announcements, notices, and seminars (`/announcements`)
- View public member and contributor information (`/members`, `/contributors/:token`), platform statistics (`/stats`), and public media (`/media`)
- Register, verify an email address, sign in, and request or complete a password reset (`/register`, `/verify-registration`, `/login`, `/forgot-password`, `/reset-password`)

### Registered users (`USER`)

Any signed-in user can:

- View and update their profile, manage their avatar, and create or revoke a public contribution-sharing link (`/profile`)
- Browse the member directory and check the status of a request to become a member (`/users`, `/member-requests/status`)
- Submit a member-access request for administrator review (`POST /member-requests`)
- Send research access requests to one or more members, including a share link, optional message, and optional expiry; view and manage their own sent requests (`/access-requests`)
- Access public research, schedule, announcement, member, and statistics features

`USER` accounts cannot upload research or presentations, or manage received access requests.

### Members (`MEMBER`)

Members have the registered-user features and can also:

- Upload papers and presentations with their publication or event details (`POST /papers/upload`, `POST /presentations/upload`)
- View upload statistics and their own submissions; download, edit, replace, or delete their uploads (`/uploads`)
- View received access requests and accept or decline them; upload a requested paper and access papers attached to their requests (`/access-requests`)

Uploads from members are submitted for administrator moderation before approval.

### Administrators (`ADMIN`)

Administrators have member-level capabilities and can additionally:

- View platform analytics (`/admin/analytics`)
- Search and manage user accounts, change application roles or account status, and delete accounts (`/admin/users`)
- Review uploaded papers and presentations, preview or download submissions, approve or reject them with a review note, and feature approved papers (`/admin/moderation`)
- Create, update, activate/deactivate, and remove schedule availability (`/admin/schedule`)
- Create, edit, and delete announcements, notices, and seminars; set audience, priority, pinned status, publication/event details, and upload PDF posters (`/admin/announcements`)
- Review and approve or decline member-access requests (`/member-requests/admin`)

Administrator-only endpoints require an authenticated `ADMIN` account. Member upload and received-request endpoints require `MEMBER` or `ADMIN` access.

## Project structure

- `routes/` — Express route definitions
- `controllers/` — Request handlers
- `models/` — Database queries and data access
- `middleware/` — Authentication, authorization, and error handling
- `config/` — Database and file-storage setup
- `utils/` — Shared server utilities

The client application is in [`../CILab-Client`](../CILab-Client).
