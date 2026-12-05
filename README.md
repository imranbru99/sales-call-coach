# Callstead

Callstead is an AI Sales Call Coach and Summary Agent. Reps paste a call transcript. A rule coach scores the talk tracks that are present or missing, writes a short summary, and keeps the action items the rep saves. There is no dialer and no audio upload.

The coach does not call a paid API. A track is present when one of its phrases appears in the transcript. The score is present tracks divided by the track count, times 100.

Website: https://imrandev.bd

## Features

- **The summary.** A substantive line has at least twelve characters after a speaker label such as Rep: or Maya Chen:. The summary starts with the first of those lines, ends with the last, then lists each hit with its excerpt and names every missing track.
- **Harbor Tools scored 20.** Only the next step is present. Discovery, budget, timeline, and competitor are missing.

## Stack

- Next.js 15 App Router, TypeScript, Tailwind CSS, ESLint
- Prisma with SQLite
- bcryptjs password hashes
- jose session tokens in an httpOnly cookie named `cc_session`
- Middleware for signed-in routes
- Permissions stored in the database and checked on every privileged action
- A `Job` table processed by `npm run jobs` or the admin button

## Setup

From this directory:

```bash
npm install
npx prisma db push
npx prisma db seed
npm run dev
```

Copy `.env.example` to `.env` if you do not already have one. `JWT_SECRET` must be at least 32 characters. `DATABASE_URL` points at the SQLite file.

Production build:

```bash
npm run build
npm start
```

Process queued jobs once, then exit:

```bash
npm run jobs
```

Check the coach against the seeded transcripts:

```bash
npm run check
```

## Accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | admin@callcoach.test | Admin12345! |
| Manager | staff@callcoach.test | Staff12345! |
| Rep | user@callcoach.test | User12345! |

New registrations become reps. Managers can use the console but cannot change roles or delete users. Those limits are permission rows (`users.roles`, `users.delete`, `roles.write`) and are enforced in the server actions, not only hidden in the interface.

## How scoring works

Seeded tracks are discovery question, next step, budget, timeline, and competitor. Keywords are edited under Admin, Talk tracks. A short token such as `q2` matches only on a word boundary.

The summary is the first substantive line, the last substantive line, a quote for each hit, and the names of the missing tracks. A substantive line has at least twelve characters after an optional speaker label.

Saving a call scores it immediately when `coachEnabled` is true. `Score now` runs the same function. `Queue CALL_COACH` inserts a job. `npm run jobs` and Admin, Jobs, Run pending jobs call the same worker. If the flag is off, the call still saves, the score is left unchanged, and a queued job completes with a skip message.

The seeded Northwind discovery call scores 100. The Harbor Tools intro scores 20, with only the next step present. That thin call is also queued as a pending `CALL_COACH` job.

## Routes

Public: `/`, `/about`, `/features`, `/pricing`, `/blog`, `/blog/[slug]`, `/contact`, `/login`, `/register`, `/privacy`, `/terms`, `/server-error`.

Rep desk: `/dashboard`, `/calls`, `/calls/new`, `/calls/[id]`, `/calls/[id]/edit`, `/actions`, `/notifications`, `/profile`.

Admin: `/admin`, `/admin/calls`, `/admin/calls/new`, `/admin/calls/[id]`, `/admin/actions`, `/admin/tracks`, `/admin/users`, `/admin/users/new`, `/admin/users/[id]`, `/admin/roles`, `/admin/permissions`, `/admin/notifications`, `/admin/audit`, `/admin/jobs`, `/admin/settings`, `/admin/blog`, `/admin/blog/new`, `/admin/blog/[id]`, `/admin/contacts`, `/admin/testimonials`, `/admin/pricing`, `/admin/media`.

CSV: `GET /api/calls/export` for `export.calls`, and `GET /api/actions/export` for `export.actions`.

Errors: `src/app/error.tsx` for a failed render, and `/server-error` for the designed server-error page. There is no `/500` route.

Also: `/sitemap.xml`, `/robots.txt`.

## Models

User, Role, Permission, RolePermission, Call (account, title, transcript, summary, score, happenedAt, plus the owning rep), TalkTrack (code, label, keywords), CallHit (callId, trackId, present, excerpt), ActionItem (callId, title, dueOn, status, plus an optional owner), Notification, AuditLog, MediaAsset, Setting, BlogPost, ContactMessage, Testimonial, PricingPlan, Job.

## Jobs

`CALL_COACH` payload is `{ "callId": "...", "requestedBy": "..." }`. The admin page and a call's Queue button insert that job.

## Limits

Notifications stay in the app. There is no outbound email, so password reset is an administrator setting a new password. Uploaded images are stored on local disk under `public/uploads`. SQLite is a single-file database. The audit log is append-only in the console. The coach does not transcribe audio and does not place calls.

## Contact
Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
