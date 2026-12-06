# AI Mock Interview

A full-stack web app where Nigerian graduates practise job interviews with an AI interviewer and get feedback at the end.

Stack: Next.js (App Router), TypeScript, Tailwind, Clerk, Convex, OpenRouter, D-ID, ElevenLabs, ArcJet.

## Setup

1. `npm install --legacy-peer-deps`
2. Copy `.env.example` to `.env.local` and fill in each key.
3. `npx convex dev` (log in, create a project; this writes `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` and generates `convex/_generated`).
4. In a second terminal: `npm run dev`, then open http://localhost:3000.

## Notes

- Never commit `.env.local`.
- The interviewer is a 3D avatar drawn in the browser (Three.js). Its mouth follows the ElevenLabs audio; if ElevenLabs fails it uses the browser voice. D-ID is no longer needed.
- Clerk webhook (`/api/webhooks/clerk`) needs a public URL; set `CLERK_WEBHOOK_SECRET` after creating it in the Clerk dashboard.
- `lib/arcjet.ts` is configured but not yet applied to the API routes.
