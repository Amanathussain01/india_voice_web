# India Voice – Services Module

This change adds authenticated public service submissions to the existing Next.js + Express + JSON-file application.

## Public navigation

The website header now exposes **Services** with these destinations:

- Grievance → `/post-grievance` (existing form and API retained)
- Job → `/job-application`
- Individual Branding → `/branding/individual`
- Organization Branding → `/branding/organization`

When a user is not signed in, the selected internal destination is passed to `/login?next=...`. Login accepts only the known internal service destinations (plus the existing `/post-news` destination), preventing external redirect URLs. Each new service page verifies the token with `/api/auth/me` before rendering the submission workflow.

## Backend endpoints

All endpoints use the existing Bearer-token session authentication.

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/community/job-applications` | Authenticated user |
| POST | `/api/community/branding-requests` | Authenticated user |
| GET | `/api/community/job-applications/mine` | Own applications |
| GET | `/api/community/branding-requests/mine` | Own branding requests |
| GET | `/api/admin/service-submissions` | Full Admin / Read Only Admin |
| PATCH | `/api/admin/service-submissions/job/:id/status` | Full Admin |
| PATCH | `/api/admin/service-submissions/branding/:id/status` | Full Admin |

The two submission endpoints accept `multipart/form-data` with a `data` field containing JSON. Job applications accept `resume` (required, PDF/DOC/DOCX) and `profilePhoto` (optional image). Branding requests accept up to eight optional `references` files. Uploads are limited to 10 MB per file.

## Persistence

Records are saved in `server/data/db.json`:

- `jobApplications[]`
- `brandingRequests[]`

The server sets the authenticated user ID/name/email, generated record ID, `pending` status and timestamps; it does not trust client-supplied identity/status fields. The existing `grievances[]` array and `/api/community/grievances` endpoint remain in place.

Service uploads are served from `/uploads/` only after checking that the requester owns the record or is an authorized administrator. Admin dashboard document access fetches files with the existing dashboard token.

## Admin dashboard

Open **Service Applications** in the dashboard sidebar to search and filter job and branding submissions, inspect their submitted fields, securely open uploaded documents, and (Full Admin only) approve or reject submissions.

## Local development

Run the existing applications using their existing package scripts:

```bash
# Terminal 1
cd server
npm install
npm run dev

# Terminal 2
cd site
npm install
npm run dev

# Terminal 3
cd dashboard
npm install
npm run dev
```

The public site should have `NEXT_PUBLIC_BACKEND_URL` set to the Express API origin when it is not running at `http://localhost:5013`. The dashboard should have `VITE_BACKEND_URL` set to the same API origin for authenticated document previews outside the Vite development proxy.
