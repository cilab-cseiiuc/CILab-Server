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

## API areas

API endpoints are mounted under `/api` and include:

- Authentication, registration, and user profiles
- Research discovery, uploads, and access requests
- Member management and membership requests
- Public and administrative schedules
- Public and administrative announcements
- Public statistics, media, and contributor pages
- Administrative user and upload moderation

## Project structure

- `routes/` — Express route definitions
- `controllers/` — Request handlers
- `models/` — Database queries and data access
- `middleware/` — Authentication, authorization, and error handling
- `config/` — Database and file-storage setup
- `utils/` — Shared server utilities

The client application is in [`../CILab-Client`](../CILab-Client).
