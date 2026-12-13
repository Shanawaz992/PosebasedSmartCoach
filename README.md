# Form Perfect AI

## Connect Supabase

This project uses the Vite browser client, not Next.js server helpers or middleware.

1. In the Supabase dashboard for your project, open **SQL Editor**, paste the contents of [`supabase/schema.sql`](./supabase/schema.sql), and run it. This creates a private `training-videos` Storage bucket, the `training_videos` metadata table, and row-level access policies that restrict each account to its own files and records.
2. The project root `.env.local` contains the Supabase project URL and publishable key. If setting up a different project, copy `.env.example` to `.env.local` and add that project's URL and publishable key.
3. Stop and restart the Vite server after editing environment variables:

   ```powershell
   npm.cmd run dev
   ```

4. Open the local URL printed by Vite, create an account, and confirm the email if Supabase requires it.
5. In Supabase **Authentication → URL Configuration**, add your local Vite URL (usually `http://localhost:5173`) to the allowed redirect URLs.

Supabase Auth handles passwords; this app does not store raw passwords. Videos are uploaded privately under `training-videos/<user-id>/<generated-file-name>`, while their exercise, file details, and storage path are saved in the `training_videos` table.

Live camera and uploaded-video practice use MediaPipe Pose Landmarker in the browser to draw pose landmarks and provide exercise cues. Squats, push-ups, and lunges also receive a live 0–100 biomechanics estimate weighted across alignment (40%), range of motion (35%), and movement control (25%), with landmark-visibility confidence shown separately. Other activities show general cues without a numeric score. Scores use 2D pose landmarks and are estimates, not medical assessments or a substitute for in-person coaching. Frames stay on the device during pose analysis; the analyzer does not send them to an LLM. Uploaded clips may still be saved privately to the account as described above. The pose model and MediaPipe runtime are served from `public/pose`.

The **Settings** page lets each browser choose a system, dark, or light theme, an accent color, and standard or larger text. These preferences are saved in that browser's local storage and are not synced to the user's account.

Only use the publishable key in this browser app. Never put a Supabase secret or service-role key in a `VITE_` variable or commit it to source control. The storage and database policies rely on the logged-in user's Supabase session.

## Development

```powershell
npm.cmd install
npm.cmd run dev
```

Check the app with:

```powershell
npm.cmd run build
npm.cmd run lint
```
