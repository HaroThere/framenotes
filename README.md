# FrameNotes

Timestamped video feedback for editors and clients. No accounts, no logins — share-link based.

## Features

- Editor creates a project with a Google Drive video link
- App generates a client share URL and a private editor dashboard URL
- Client watches the video and leaves timestamped comments
- Client submits revisions, which locks the project
- Editor views comments, exports a PDF, or deletes the project

## Tech Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Supabase (Postgres)
- jsPDF for PDF generation
- nanoid for share tokens

## Setup

1. `npm install`
2. Create a Supabase project and run `supabase/schema.sql` in the SQL editor
3. Copy `.env.example` to `.env.local` and fill in your Supabase URL and anon key
4. `npm run dev`

## Deploy to Vercel

1. Push to GitHub
2. Import the repo in Vercel
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Project Settings → Environment Variables
4. Deploy

## Notes on the Drive iframe limitation

Cross-origin iframes (Google Drive's `/preview`) don't expose `currentTime` to the parent
page. The app handles this by:

1. Trying the native HTML5 `<video>` element first using Drive's direct stream URL
   (`uc?export=download&id=...`). When this works, comments capture the live playback time.
2. Falling back to the Drive `/preview` iframe if the direct stream fails (CORS, large
   files, certain account types). In this mode the user types the timestamp manually —
   the UI provides a clearly labelled MM:SS / HH:MM:SS input.

For production, consider hosting videos on a CDN (Cloudflare Stream, Mux, Bunny) where
direct streaming and full player control are reliable.

## Security note

This MVP relies on the secrecy of share/dashboard tokens — anyone with the URL has
the corresponding access. For stricter isolation, replace the anon Supabase key with a
service-role key on the server, tighten RLS policies, and rate-limit the API routes.

## Keyboard shortcuts

- **C** in the review page: focus the comment box and pin the current playback time

## License

MIT
