# Recovery AI

An AI-powered **Account Recovery Assistant** that helps users understand platform
issues, read uploaded notices, and generate professional, truthful documents such
as appeals, Additional Information, email replies and customer updates — while
guiding them through **official recovery processes only**.

It works like a specialized ChatGPT for account recovery. Supports **English and
Bangla**, with automatic language detection.

> This is not a hacking tool. Recovery AI only assists with legitimate, official
> recovery flows and never helps with hacking, bypassing security, fake documents,
> fake evidence, impersonation, or any activity outside official processes.

---

## Features

- **Smart AI chat** — ask about Facebook, Instagram, Meta Business, Meta Ads,
  Business Manager, YouTube, Google, Gmail, AdSense, Play Console, copyright,
  trademark, monetization, disabled/hacked accounts, identity verification,
  community standards, policy issues and appeals.
- **Smart mode routing** — Recovery AI decides whether you need a simple answer,
  a step-by-step recovery guide, an appeal, Additional Information, an email
  reply, a customer message, or a follow-up — and only generates what is needed.
- **OCR pipeline** — upload **PNG, JPG, JPEG, WEBP or PDF**. Text is extracted and
  key facts are pulled out automatically: platform, error, notice, report number,
  case ID, reference number, email, reason and required action.
  - Gemini vision primary, **Tesseract.js fallback**.
  - PDFs are parsed server-side with `pdfjs-dist`.
- **Document generation** — professional appeals, Additional Information
  submissions, email replies and customer updates, using **only facts provided
  by the user**. Missing facts trigger follow-up questions instead of guessing.
- **Languages** — English and Bangla, auto-detected per message.
- **Modern dark-mode UI** — ChatGPT-inspired chat layout, sidebar with chat
  history, Markdown rendering, syntax highlighting, image preview, file upload,
  typing animation, streaming responses, auto-scroll. Responsive on mobile.

## Tech stack

| Layer    | Technology                                                                        |
| -------- | --------------------------------------------------------------------------------- |
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, shadcn/ui, Lucide    |
| Data     | Supabase (Auth + PostgreSQL + Storage)                                            |
| AI       | Google Gemini API (text + vision)                                            |
| OCR      | Gemini vision, Tesseract.js (fallback), pdfjs-dist                             |
| Forms    | React Hook Form + Zod                                                             |
| Client   | TanStack Query, Framer Motion, `@supabase/ssr`                                    |
| Deploy   | Vercel (+ GitHub Actions CI)                                                      |

## Folder structure

```text
.
├── .env.example                      # Environment variable template
├── .github/workflows/ci.yml          # CI: typecheck, lint, build
├── supabase/migrations/0001_init.sql # Full database schema + RLS + storage
├── vercel.json                       # Vercel runtime settings
├── public/logo.svg
└── src/
    ├── app/
    │   ├── layout.tsx                # Root layout (dark mode, providers)
    │   ├── page.tsx                  # Landing page
    │   ├── globals.css
    │   ├── (auth)/
    │   │   ├── login/page.tsx
    │   │   └── register/page.tsx
    │   ├── (app)/                    # Authenticated shell (sidebar + topbar)
    │   │   ├── layout.tsx
    │   │   ├── chat/page.tsx         # New chat
    │   │   ├── chat/[id]/page.tsx    # Existing chat
    │   │   └── history/page.tsx      # Generated documents
    │   └── api/
    │       ├── chat/route.ts         # Streaming AI chat (SSE)
    │       ├── upload/route.ts       # File upload + OCR + storage
    │       ├── generated/route.ts    # List generated documents
    │       └── auth/callback/route.ts
    ├── components/                   # shadcn/ui + chat + layout + history
    ├── hooks/                        # use-chat, use-upload, use-chats
    ├── lib/
    │   ├── ai/                       # prompts, mode router, Gemini engine
    │   ├── ocr/                      # vision + tesseract + pdf pipeline
    │   ├── supabase/                 # server / browser / admin clients
    │   ├── constants.ts
    │   ├── types.ts
    │   ├── utils.ts
    │   └── validations.ts            # Zod schemas
    ├── middleware.ts                 # Session refresh
    └── ...
```

## Database schema

Tables (all with Row Level Security, owned-scoped policies):

- `profiles` — one-to-one with `auth.users`, stores name, avatar, role, language
- `chats` — conversation records (title, mode, platform)
- `messages` — chat messages with mode/platform metadata
- `uploads` — uploaded files, storage path, OCR text + extracted data
- `generated_appeals`
- `generated_additional_info`
- `generated_email_replies`
- `generated_customer_replies`

A trigger creates a profile row automatically on sign-up. An `uploads` storage
bucket is created and opened for authenticated users.

## Getting started

### 1. Prerequisites

- Node.js 20+
- A Supabase project
- A Google Gemini API key (free tier at <https://aistudio.google.com/apikey>)

### 2. Supabase

1. Create a project at <https://supabase.com>.
2. Open **SQL Editor** and run `supabase/migrations/0001_init.sql`.
3. Enable the authentication providers you want:
   - **Email/password**: enabled by default.
   - **Google**: Auth → Providers → Google → configure → add
     `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect
     URL, and set your app callback URL in the app to
     `http://localhost:3000/api/auth/callback`.
4. Grab **Project URL** and the **anon public** key from Project Settings → API.

### 3. Environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Supabase publishable (client) API key (`sb_publishable_...`) |
| `SUPABASE_SERVICE_ROLE_KEY` | yes* | Server-only key for admin operations |
| `GEMINI_API_KEY` | yes | Google Gemini API key (server-side, never exposed to the browser) |
| `GEMINI_MODEL` | no | Default `gemini-2.5-flash` |
| `GEMINI_VISION_MODEL` | no | Vision model for OCR, defaults to `GEMINI_MODEL` |
| `NEXT_PUBLIC_APP_URL` | no | App origin, defaults to `http://localhost:3000` |
| `ALLOWED_EMAIL_DOMAIN` | no | If set, only this email domain may register |
| `NEXT_PUBLIC_STORAGE_BUCKET` | no | Storage bucket name, default `uploads` |

> `*` `SUPABASE_SERVICE_ROLE_KEY` is only needed for admin-level operations. The
> app works with the publishable key alone for all user flows.
>
> Legacy note: if your Supabase project still uses an anon key, you can set
> `NEXT_PUBLIC_SUPABASE_ANON_KEY` as a fallback — the app prefers
> `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` when both are set.

### 4. Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

### 5. Deploy to Vercel

1. Push this repository to GitHub.
2. Import it in Vercel (framework auto-detected as Next.js).
3. Add every variable from `.env.local` to **Project → Settings → Environment
   Variables** (mark `SUPABASE_SERVICE_ROLE_KEY` as *Server*).
4. Deploy.

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs
typecheck → lint → build on every push/PR. Add these secrets to your repository
so the build step passes in CI:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
NEXT_PUBLIC_APP_URL
```

### 6. Locking down sign-ups (optional)

Set `ALLOWED_EMAIL_DOMAIN` to restrict registration, or disable the public
sign-up in Supabase Dashboard → Auth → Settings and rely on invites.

## API routes

| Route | Method | Description |
| --- | --- | --- |
| `/api/chat` | POST | Streaming chat. Body: `{ chatId?, messages[], attachments?, language?, stream? }`. Emits newline-delimited JSON: `{"delta":"..."}` then `{"done":true,...}`. |
| `/api/upload` | POST | Multipart `file` + optional `chatId`. Stores in Supabase Storage, runs OCR, returns upload record with extracted text/data. |
| `/api/generated` | GET | Lists generated documents. `?kind=appeals\|additional_info\|email_replies\|customer_replies` |
| `/api/auth/callback` | GET | OAuth/email-redirect session exchange. |

## AI behavior & safety

- The model is prompted to **never fabricate facts**. It extracts case IDs,
  report numbers, emails and required actions only from what you provide.
- In document modes (appeal, additional information, email reply, customer
  message), if critical facts are missing the AI **asks only the necessary
  follow-up questions** before generating anything.
- Generated documents are stored in the `generated_*` tables and shown under
  **Documents** in the sidebar.
- Hard safety rules prohibit hacking, bypassing security, fake documents,
  fake evidence, impersonation and misrepresentation.

## Troubleshooting

- **`Missing SUPABASE_URL` / auth errors** — verify `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set, and that the SQL migration ran.
- **`Missing GEMINI_API_KEY`** — the chat/OCR features need `GEMINI_API_KEY` set
  as a server environment variable.
- **OCR returning little text for PDFs** — `pdfjs-dist` extracts embedded text.
  Scanned/image-only PDFs need a text layer; upload screenshots instead.
- **Google sign-in redirects with `error=auth`** — confirm the callback URL is
  registered in Supabase Auth → URL Configuration.

## License

Private/internal project. Not affiliated with Facebook, Meta, Google or YouTube.
