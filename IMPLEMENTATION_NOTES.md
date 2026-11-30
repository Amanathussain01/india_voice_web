# India Voice – RBAC and Admin Upgrade

## What changed

- Added a permission catalogue and centralized backend authorization helpers (`hasPermission`, `requirePermission`, and `requireAnyPermission`).
- Added an idempotent migration for existing accounts:
  - `full-admin` → `internal-team` / `Super Admin`
  - `read-only-admin` → `internal-team` / `Administrator`
  - legacy admin reporters → `internal-team` / `Reporter`
  - public contributors and ordinary registrations → `public-user`
- Preserved user IDs, password hashes, login credentials, and existing service records.
- Added the job approval workflow. Approval requires a designation and an explicit permission selection; it promotes the existing account rather than creating another one. Rejection records who/when/reason. Rejecting a previously approved application revokes team access if no other approved application remains.
- Replaced dashboard summary cards with Published Posts, Pending Posts, Rejected Posts, India Voice Team, and Public Users. Drafts remain in Posts Management.
- Rebuilt Users Management around India Voice Team and Public Users, including filters, profile details, service history, permission editing, activation, and public-user blocking. Removed the Add Reporter UI and its form.
- Added pending-post rejection with rejection metadata and status filters.
- Added permission-protected APIs for dashboard activity/statistics, analytics, media, editorial taxonomy/content, grievance assignment, settings, and administrator access management.

## Important API additions

- `PATCH /api/admin/service-submissions/job/:id/approve`
- `PATCH /api/admin/service-submissions/job/:id/reject`
- `POST /api/posts/:id/reject`
- `GET /api/admin/dashboard/stats`
- `GET /api/admin/dashboard/activity`
- `GET /api/admin/public-users`
- `GET /api/admin/public-users/:id`
- `PATCH /api/users/:id/permissions`
- `PATCH /api/users/:id/designation`
- `POST /api/uploads/videos`
- `GET /api/admin/media`
- `DELETE /api/admin/media/:id`
- `GET /api/admin/analytics`
- `GET /api/editorial/taxonomy`
- `PATCH /api/admin/editorial/categories`
- `PATCH /api/admin/editorial/tags`
- `PATCH /api/posts/:id/editorial`
- `PATCH /api/grievances/:id/assign`
- `PATCH /api/admin/settings`

Existing endpoints were extended where possible instead of replacing the existing Services module.

## Security notes

- The server reloads the current user record and permissions on authenticated requests; authorization is not based only on browser localStorage.
- Super Admin remains the highest privilege. Ordinary administrators cannot assign permissions they do not possess or promote anyone to Super Admin.
- Designation and permissions are stored separately.
- Public users do not receive dashboard access unless an authorized workflow promotes them.
- Job approval does not create duplicate user accounts.

## Validation performed

- `node --check server/index.js` passed.
- Dashboard JSX syntax transpilation passed using the installed TypeScript compiler.
- All 48 existing site `.ts` / `.tsx` files passed syntax transpilation.
- Full Vite / Next.js production builds and live API integration tests could not be completed in this environment because project dependencies are not installed and the offline npm cache does not contain the required packages. Run `npm install` (or `npm ci`) in `server/`, `dashboard/`, and `site/`, then run each project's build/start scripts to complete environment-level verification.
