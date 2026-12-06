# AI Mock Interview

A full-stack web application that lets job seekers rehearse interviews with a spoken, animated AI interviewer and get written feedback on every answer. It was built as a final-year project for the B.Sc. Computer Science programme at Rivers State University, Port Harcourt, Nigeria, with Nigerian graduates in mind.

- **Author:** Briggs Sophia Ibiyekaribo (DE.2022/7418)
- **Supervisor:** Dr. Ebere E. Omeagbu
- **Repository:** https://github.com/klalitec-del/ai-mock-interview

---

## 1. The problem

Many graduates reach their first interviews with no practice. Human mock interviews depend on finding someone with the time and the right experience, paid coaching is out of reach for many people, and reading lists of common questions doesn't prepare you to answer out loud under pressure. Candidates also rarely get specific feedback on what they said.

## 2. What the app does

1. The user signs up or signs in.
2. They choose a job role, experience level, interview type (behavioural, technical or mixed) and number of questions (5, 10 or 15).
3. An AI model writes a question set for that role and level.
4. A 3D interviewer asks each question out loud. The user answers by speaking into the microphone or by typing.
5. When the last answer is submitted, the AI scores the whole interview and writes feedback: an overall score out of 100, a short summary, and for every question a score, strengths and areas to improve.
6. The dashboard keeps a history of interviews and links back to each feedback report.

## 3. Features

- Account creation and sign-in with email or social login
- Role-specific question generation (15 job roles to choose from)
- Spoken questions with a 3D avatar whose mouth moves with the audio
- Voice answers using the browser's speech recognition, or typed answers
- End-of-interview evaluation with per-question scores, strengths and improvements
- Dashboard with interview history and completion count
- Real-time data updates, so the dashboard and feedback pages refresh without a reload
- Fallbacks so the interview still works if a service is unavailable (browser voice instead of ElevenLabs)

## 4. Tech stack

| Layer | Technology | Why it is used |
|---|---|---|
| Framework | **Next.js 15** (App Router) with **React 19** | Pages, layouts and API routes in one project; server and client components |
| Language | **TypeScript** | Type safety across the frontend, API routes and database functions |
| Styling | **Tailwind CSS 3** | Utility-first styling, responsive layout |
| Icons and helpers | **lucide-react**, **clsx**, **tailwind-merge**, **class-variance-authority** | Icons and class-name handling |
| Authentication | **Clerk** (`@clerk/nextjs` v7) | Sign-up, sign-in, sessions, route protection and user management |
| Database | **Convex** | Serverless database with typed queries and mutations and real-time subscriptions |
| 3D rendering | **Three.js** and **@react-three/fiber** | Draws the interviewer in the browser |
| Rate limiting | **ArcJet** (`@arcjet/next`) | Token-bucket limiter, configured in `lib/arcjet.ts` |
| Webhook verification | **svix** | Verifies Clerk webhook signatures |
| Hosting | **Vercel** (site) and **Convex Cloud** (database) | Deployment |

## 5. External APIs and services

### OpenRouter (language model)
Used in two API routes, `app/api/generate-questions` and `app/api/evaluate-responses`. Both call OpenRouter's chat completions endpoint with the model `openrouter/auto`, which picks an available model. Question generation uses a temperature of 0.7 for variety and evaluation uses 0.3 for consistent scoring. The model is told to return only JSON, and the server extracts the JSON from the reply with a regular expression before saving it.

### ElevenLabs (text to speech)
`app/api/text-to-speech` converts each question to natural speech using the `eleven_multilingual_v2` model and a female voice. The audio is sent to the browser as MP3.

### Web Speech API (browser)
Two uses:
- `SpeechRecognition` / `webkitSpeechRecognition` turns the candidate's spoken answer into text. It works in Chromium-based browsers such as Chrome and Edge.
- `SpeechSynthesis` is the fallback voice when ElevenLabs is unavailable.

### Web Audio API (browser)
An `AnalyserNode` measures the loudness of the ElevenLabs audio many times a second. That value drives how far the avatar's mouth opens.

### Clerk
Handles identity. A webhook at `app/api/webhooks/clerk` copies new and updated users into Convex, after verifying the request signature with svix.

### Convex
Stores users, interviews and feedback. The frontend reads data through live queries, and the API routes write to it through the Convex HTTP client.

### ArcJet
A token-bucket rate limiter (refills 10 tokens per 60 seconds, capacity 20) is set up in `lib/arcjet.ts` to protect expensive routes. It is configured but not yet applied to the API routes (see Roadmap).

## 6. The 3D interviewer

The interviewer is a 3D character loaded from `public/avatar.glb` and drawn with Three.js through React Three Fiber. The model was created with Avaturn.

The exported model has no built-in mouth animation, so `components/AvatarDisplay.tsx` does it in code:

- The audio's loudness controls an "openness" value between 0 and 1.
- A set of vertices around the chin and lower lip is lowered by that value.
- A flat mouth shape with teeth is drawn at the lip line and grows with the same value.
- The head sways and nods slightly, more while speaking, and the character blinks at random intervals.
- The T-pose arms from the export are rotated down to the character's sides.
- If a different model with standard face blendshapes (`jawOpen`, `mouthOpen`, `viseme_aa`, `eyeBlinkLeft/Right`) is placed at `public/avatar.glb`, the component uses those instead.
- If `avatar.glb` is missing, a simple built-in cartoon character is shown.
- The mouth position can be nudged with the `MOUTH_OFFSET` constant at the top of the file.

An earlier version used D-ID talking-photo video. It was replaced because it depended on paid credits, took a long time to render each clip and failed when credits ran out. `app/api/did-stream/route.ts` is left over from that version and is no longer called; it can be deleted.

## 7. How a session works

```
Browser                          Next.js API routes             Services
-------                          ------------------             --------
Sign in  ------------------------------------------------------> Clerk
New interview form
   POST /api/generate-questions -> check session (Clerk)
                                 -> prompt the model ----------> OpenRouter
                                 -> save interview -------------> Convex
Interview page (live query) <-------------------------------------- Convex
   POST /api/text-to-speech     -> text to MP3 ----------------> ElevenLabs
   audio plays, mouth follows loudness (Web Audio API)
   candidate speaks (Web Speech API) or types
   saveResponse mutation  -------------------------------------> Convex
Last answer:
   POST /api/evaluate-responses -> read all answers <----------- Convex
                                 -> score and comment ---------> OpenRouter
                                 -> save feedback --------------> Convex
Feedback page (live query) <--------------------------------------- Convex
```

## 8. Data model

Defined in `convex/schema.ts`.

**users**: `clerkId`, `email`, `name`, `imageUrl?` (index: `by_clerk_id`)

**interviews**: `userId`, `jobRole`, `experienceLevel`, `interviewType`, `questionCount`, `questions[]`, `responses[]` (each with `questionIndex`, `question`, `answer`), `status` (`in_progress` or `completed`), `createdAt` (index: `by_user`)

**feedback**: `interviewId`, `userId`, `overallScore`, `summary`, `questionFeedback[]` (each with `question`, `score`, `strengths[]`, `improvements[]`), `createdAt` (index: `by_interview`)

Saving feedback checks for an existing record for the interview first, so evaluating twice does not create duplicates.

## 9. Project structure

```
app/
  (auth)/sign-in, sign-up     Clerk sign-in and sign-up pages
  (root)/
    layout.tsx                Redirects signed-out users to sign-in
    dashboard/                Stats and interview history
    interview/new/            Interview setup form
    interview/[id]/           Live interview with avatar
    feedback/[id]/            Score and per-question feedback
  api/
    generate-questions/       OpenRouter question generation
    evaluate-responses/       OpenRouter scoring and feedback
    text-to-speech/           ElevenLabs audio
    webhooks/clerk/           Syncs Clerk users to Convex
    did-stream/               Legacy D-ID route, unused
  layout.tsx                  ClerkProvider and Convex provider
  page.tsx                    Landing page
components/
  AvatarDisplay.tsx           3D interviewer, audio and lip movement
  ConvexClientProvider.tsx    Convex React client
convex/                       Schema, queries and mutations
lib/                          Helpers (ElevenLabs client, ArcJet, class names)
public/avatar.glb             3D character model
middleware.ts                 Clerk route protection
```

## 10. Getting started

### Requirements
- Node.js 20.9 or newer
- Accounts (free tiers are enough) at Clerk, Convex, OpenRouter and ElevenLabs. ArcJet is optional for now.
- A Chromium-based browser (Chrome or Edge) for voice input

### Install
```bash
git clone https://github.com/klalitec-del/ai-mock-interview.git
cd ai-mock-interview
npm install --legacy-peer-deps
```

### Environment variables
Copy `.env.example` to `.env.local` and fill it in. Never commit `.env.local`.

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk dashboard, API keys |
| `CLERK_SECRET_KEY` | Clerk dashboard, API keys |
| `CLERK_WEBHOOK_SECRET` | Clerk dashboard, Webhooks (after creating the endpoint) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-up` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | `/dashboard` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | `/dashboard` |
| `CONVEX_DEPLOYMENT` | Written by `npx convex dev` |
| `NEXT_PUBLIC_CONVEX_URL` | Written by `npx convex dev` |
| `OPENROUTER_API_KEY` | openrouter.ai, Keys |
| `ELEVENLABS_API_KEY` | elevenlabs.io, API keys |
| `ARCJET_KEY` | app.arcjet.com (optional for now) |

### Run
In one terminal:
```bash
npx convex dev
```
In a second terminal:
```bash
npm run dev
```
Open http://localhost:3000.

## 11. Deployment

1. Push the repo to GitHub.
2. Import it in Vercel and add the environment variables above.
3. Use the Convex deployment URL in `NEXT_PUBLIC_CONVEX_URL`. For a separate production database, run `npx convex deploy`.
4. In Clerk, add a webhook endpoint at `https://<your-app>.vercel.app/api/webhooks/clerk` for `user.created` and `user.updated`, then put its signing secret in `CLERK_WEBHOOK_SECRET` and redeploy.

## 12. Security notes

- All API routes except the webhook check the Clerk session and return 401 for signed-out requests.
- The webhook rejects any request whose Svix signature does not verify.
- API keys live only in environment variables on the server. Only the Clerk publishable key and the Convex URL are exposed to the browser, as intended.
- `.env.local` is in `.gitignore`.

## 13. Known limitations

- Voice answers depend on the browser's speech recognition, which works best in Chrome and Edge and needs microphone permission.
- Feedback quality depends on whichever model OpenRouter's auto-routing picks, so results can vary between runs.
- The avatar is a stylised 3D character. Its mouth movement is built in code because the model has no face blendshapes, so it looks like an animated figure and not a real person.
- Feedback is only generated at the end of the interview, not after each answer.
- Free tiers of OpenRouter and ElevenLabs have usage limits.

## 14. Roadmap

- Apply the ArcJet rate limiter to the API routes
- Use a model with full face blendshapes for more natural lip movement
- Analyse delivery from the audio itself, such as pace, filler words and pauses
- Let users practise with their own job description
- Export feedback reports as PDF
- Progress charts across several interviews

## 15. Credits

- 3D avatar model created with [Avaturn](https://avaturn.me)
- Language model access through [OpenRouter](https://openrouter.ai)
- Voice by [ElevenLabs](https://elevenlabs.io)
- Authentication by [Clerk](https://clerk.com), database by [Convex](https://convex.dev)
