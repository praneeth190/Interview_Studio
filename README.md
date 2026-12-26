# AI Mock Interview

This Next.js application creates role-specific interviews, accepts typed or spoken answers, generates adaptive follow-ups, and displays per-answer feedback. One Next.js process serves the pages, API routes, and server actions. Neon, Clerk, Gemini, and AssemblyAI are hosted services.

## Where the data lives

The development connection was verified against **Neon PostgreSQL**, database **ai-interview**, schema **public**, with an endpoint in **AWS us-east-1**. Other installations use the target configured in their environment. Stopping Next.js leaves the database intact.

| Data | Destination and lifetime |
| --- | --- |
| Account and sign-in session | Clerk manages identity and authentication. The app stores the owner ID on new interviews and copies the primary email into interview and answer records. |
| Role, description, experience, creator, dates, generated questions and model answers | Neon, `public."mockInterview"`. Adaptive questions become part of the same interview. |
| Typed answers, speech transcripts, feedback and scores | Neon, `public."userAnswer"`. Each successful submission inserts one row. |
| Résumé PDF | Browser file selection and Next.js memory during parsing. Extracted text returns to the browser and goes to Gemini in the initial prompt. There is no dedicated PDF or résumé-text column. Generated questions can contain résumé details. |
| Microphone audio | Browser recording chunks, then the Next.js transcription route and AssemblyAI. The app saves the transcript in Neon before scoring. AssemblyAI receives the audio and creates a transcription job. |
| Camera and microphone preview | Live webcam preview and audio frequency bars run in the browser. The app has no video upload or recording archive. |
| Interview progress | Browser `sessionStorage` holds the deadline, current question index and saved index under `interview:<userId>:<mockId>` and its `:index` and `:saved` keys. Finishing clears these keys. |
| Unsaved text, transcript and recording | Text drafts use tab storage. Recordings are memory only. Closing the tab can discard unfinished work. |

The app implements no scheduled deletion of database rows or provider-side transcripts. Check provider account settings for retention and deletion policies. The Neon region above describes the database endpoint only. Errors can also appear in browser and server logs.

**Secrets.** Keep DATABASE_URL, CLERK_SECRET_KEY, GEMINI_API_KEY and ASSEMBLYAI_API_KEY in the ignored .env.local file for development and the hosting provider's secret settings for deployment. Drizzle and Next.js read the same server-only DATABASE_URL. Rotate the previously exposed Neon password and replace it in every environment. Removing the credential from current source does not erase prior Git history or deployed assets.

## Architecture

```mermaid
flowchart TD
    UI["Browser · React dashboard and interview"]
    Clerk["Clerk · sign-in and session"]
    Server["Next.js · server actions and API routes"]
    Neon[("Neon PostgreSQL")]
    PDF["Node.js PDF parser"]
    AI["Google Gemini"]
    ASR["AssemblyAI"]
    UI <-->|Authentication| Clerk
    UI <-->|Requests and results| Server
    Server -->|Identity checks in server actions| Clerk
    Server <-->|Drizzle ORM over HTTP| Neon
    Server <-->|PDF to text| PDF
    Server <-->|Prompts and generated JSON| AI
    Server <-->|Audio and transcript| ASR
```

- **UI** uses Next.js 16 App Router, React 19, Tailwind CSS, Radix UI and Lucide icons. Browser media APIs handle recording, speech playback and visualization.
- **Application server** runs Next.js route handlers and server actions. There is no separate Python backend. The repository's paper-generation script and research PDFs are independent of the web app.
- **Persistence** uses Drizzle ORM with the Neon serverless HTTP driver. Database access is server-only. Clerk user IDs scope new interviews. Legacy interviews with no owner ID use the verified primary email.
- **AI services** use [utils/generateText.js](utils/generateText.js) for Gemini text generation and the AssemblyAI SDK for transcription. OpenAI is not used in the active interview flow.

## End-to-end workflow

### 1. Sign in and load history

Visiting `/` redirects to `/dashboard`. [proxy.js](proxy.js) requires Clerk authentication for dashboard routes. The sign-in page is at `/sign-in`. [getInterviews.js](app/dashboard/getInterviews.js) reads the current user's primary email, filters interviews by owner ID or legacy `createdBy`, and orders them by descending ID. Legacy rows depend on the original verified email.

The dashboard also links to `/dashboard/question` and `/dashboard/works` for question categories and usage instructions.

### 2. Create an interview

[AddNewInterview.jsx](app/dashboard/_components/AddNewInterview.jsx) collects the role, job description or technology stack, years of experience, and an optional PDF résumé.

1. If a PDF is selected, the browser sends it to `/api/parse-resume`. The Node.js handler uses canvas, pdf-parse and its matching PDF.js worker. Scanned images need OCR before upload.
2. Select Technical, Behavioral, HR screening, System design, Coding, Leadership or Mixed, and a difficulty from Beginner to Expert. Coding answers are evaluated as text. These settings guide question generation, follow-ups and evaluation.
3. The authenticated createInterview server action sends role details and optional extracted text to Gemini. It validates five questions and stores them alongside mode, difficulty and optional match data in jsonMockResp. Existing interviews without these settings still work.
4. With a r?sum?, the setup page and report show the rounded percentage of identified requirements supported by r?sum? evidence, plus gaps and a suggestion. This estimate depends on the supplied text. The raw r?sum? is not saved as a database field.

An interview can exist with zero answers. Creation alone produces no performance report.

### 3. Check devices and start

The setup page displays the job details and offers a camera and microphone test. The audio visualizer draws the microphone frequency spectrum. Start interview requests fullscreen and opens `/dashboard/interview/<mockId>/start`. Fullscreen is optional.

The session loads the interview through an ownership-checked server action. A ten-minute countdown starts after loading. Refreshing the same tab can restore the deadline and question position. The final minute displays a warning. The question panel supports read-aloud and stop controls.

### 4. Answer, score and save

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js
    participant A as AssemblyAI
    participant G as Gemini
    participant D as Neon
    opt Recorded answer
        B->>N: POST /api/transcribe with audio
        N->>A: Upload and transcribe
        A-->>N: Transcript
        N-->>B: Answer text
    end
    B->>N: POST /api/save-answer with stable submission ID
    N->>D: Check ownership and persist answer
    N->>G: Request evaluation
    G-->>N: Generated scores and suggestions
    N->>D: Update saved answer
    N-->>B: Success
```

- **Voice** uses MediaRecorder. Stopping recording releases the microphone and begins transcription. AssemblyAI uses language detection with universal-3-pro and universal-2. A successful transcript enters scoring automatically.
- **Text** is submitted for storage and scoring when the candidate chooses **Save answer**.
- **Scoring** requests six numbers from 0 to 10 and written suggestions. Overall rating measures answer quality, communication measures clarity and structure, and confidence measures directness of wording. Gemini receives text for scoring. Voice pitch, facial expressions and body language are outside this evaluation.
- **Recovery** stores typed drafts and transcripts in per-user sessionStorage. A refresh in the same tab restores the unfinished answer. Raw audio stays in memory only. Submitting persists the answer first. Reusing its submission ID prevents duplicate inserts. A 202 response means the answer was saved and scoring is pending. Expand the answer on the feedback page and select Retry scoring.
- **Detailed feedback** adds accuracy, relevance, completeness, strengths, gaps, an improved answer and a practice exercise. Older answers retain their original feedback.
- **Analytics** shows interviews with answers, total submissions, score averages and the six latest scored interviews ordered by creation. Select a bar to view the report. Pending scores are excluded from averages.

### 5. Adapt the interview

[questions.js](app/dashboard/interview/%5BinterviewId%5D/start/questions.js) loads the interview using its ID and the signed-in user's primary email. **Next question** advances through the existing queue. **Ask a follow-up** inserts one question after the current saved answer. At the end of the queue, the candidate can finish or request three additional questions.

The server checks the latest saved question, passes up to eight recent question–answer pairs, the existing questions, role and experience to Gemini, and requests clarification, greater depth or a harder topic. It validates the batch size and rejects empty or duplicate questions. A conditional update checks the original JSON before writing, so a concurrent edit triggers a reload of the stored queue.

### 6. Finish and view feedback

End interview opens `/dashboard/interview/<mockId>/feedback`. At expiry the app stops active recording and waits for pending work. If necessary, finish saving the current answer. An interview with no saved answers cannot produce feedback.

Choose **Download PDF** on any nonempty feedback page to export all answers, scores, available coaching details and r?sum? analysis. The browser creates the file with pdfmake. Pending evaluations are marked in the report.

The feedback page reads answers by `mockId` in ascending row ID order. It displays each question, submitted answer, written feedback and available scores. The overall result is the arithmetic mean of answer ratings, rounded to one decimal. Older values such as `7/10` are supported. Pending ratings are excluded. Communication and confidence are displayed separately.

| Average out of 10 | Label |
| --- | --- |
| 8.5 or higher | Excellent |
| 7 to below 8.5 | Good |
| 5 to below 7 | Average |
| Below 5 | Needs work |

Repeated attempts under one interview ID share the same answer history. There is no separate attempt ID or completion flag. A new submission ID represents a separate answer.

## Database reference

[utils/schema.js](utils/schema.js) defines both tables. PostgreSQL identifiers are case-sensitive when quoted.

| Table | Columns and meaning |
| --- | --- |
| `mockInterview` | `id` serial primary key, `mockId` UUID stored as varchar, `jsonMockResp` serialized JSON text, `jobPosition`, `jobDesc`, `jobExperience`, `createdBy`, `createdAt`. New rows also have an ownerId. Legacy ownerId values may be null. |
| `userAnswer` | `id` serial primary key, required `mockId` and `question`, optional unique `submissionId`, JSONB `details`, `userAns`, `feedback`, `rating`, `communicationScore`, `confidenceScore`, `userEmail`, `createdAt`. |

Drizzle maps `UserAnswer.mockIdRef` to the physical column `"mockId"`. The logical relationship is one interview to many answers. The schema declares no foreign key. Dates use `DD-MM-YYYY` strings. Scores and experience are stored as strings. Row IDs determine ordering.

To inspect one interview, open the Neon SQL Editor for the configured project, branch and database. Replace the placeholder with the UUID between `/interview/` and `/feedback` in the browser URL. This read-only query returns counts without exposing answer text.

```sql
SELECT i."mockId", i."createdAt",
       count(a.id) AS saved_answers,
       count(a.feedback) AS feedback_rows
FROM public."mockInterview" AS i
LEFT JOIN public."userAnswer" AS a ON a."mockId" = i."mockId"
WHERE i."mockId" = 'REPLACE_WITH_INTERVIEW_UUID'
GROUP BY i.id, i."mockId", i."createdAt";
```

No row means the ID is absent from this database. A row with zero answers means the interview exists but no submission reached storage. For a graphical view, use the Neon Tables view or Drizzle Studio after checking its target.

## API and access boundaries

All four endpoints use POST. The file field is named `file`. JSON callers set `Content-Type: application/json`.

| Endpoint | Input | Success |
| --- | --- | --- |
| [parse-resume](app/api/parse-resume/route.js) | Multipart PDF | `{ "text": "..." }` |
| [transcribe](app/api/transcribe/route.js) | Multipart audio | `{ "text": "..." }` |
| [generate](app/api/generate/route.js) | `{ "prompt": "..." }` | `{ "text": "..." }` containing generated text |
| [save-answer](app/api/save-answer/route.js) | mockIdRef, submissionId, question, userAns. To retry send mockIdRef, submissionId and retry=true. | 200 scored or 202 saved pending scoring |

All four routes check Clerk authentication. Dashboard actions check ownership when accessing a specific interview. The save endpoint validates question membership and derives the email and scores on the server.

## Local setup

Use Node.js 22.13+ on the 22.x line and npm to satisfy the installed PDF dependencies. Use a browser with microphone and camera support. Access devices over localhost or HTTPS.

From this repository's root in PowerShell, enter the folder containing package.json. If dependencies are already installed, skip the install command.

```powershell
Set-Location .\ai-interview
npm.cmd ci
```

Create or update `.env.local` in that folder. Preserve existing credentials. The following names reflect the current implementation. Use an isolated development database with limited privileges for development.

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=<clerk-publishable-key>
CLERK_SECRET_KEY=<clerk-secret-key>
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/dashboard
DATABASE_URL=<development-neon-postgresql-url>
GEMINI_API_KEY=<gemini-key>
ASSEMBLYAI_API_KEY=<assemblyai-key>
```

`GOOGLE_API_KEY` takes precedence over `GEMINI_API_KEY` if both exist. The configured model is `gemini-3-flash-preview`. Clerk handles authentication. Gemini powers initial questions, feedback and follow-ups. AssemblyAI is needed for voice input. Keep real credential values out of documentation and Git.

**Database setup.** Confirm the target branch before applying changes. For a fresh database run `npm.cmd run db:push`. For an existing database missing the owner and submission fields, apply [upgrade.sql](upgrade.sql) once in Neon SQL Editor. This upgrade has already run on the original development database. `npm.cmd run db:studio` opens the configured database for inspection.

```powershell
npm.cmd run dev
```

Open [localhost:3000](http://localhost:3000) or the port printed in the terminal. Restart after environment changes. Press Ctrl+C to stop. For a local production check, stop the development server, then run the following from the same folder.

```powershell
npm.cmd run build -- --webpack
npm.cmd run start
```

The webpack build can warn about dynamic PDF worker resolution. Exercise PDF upload on the target runtime. The parser uses Node.js and native canvas support. Hosting must support server execution, file uploads and requests long enough for transcription and generation.

## Verification and troubleshooting

1. Sign in and confirm the dashboard loads your interview history.
2. Create a test interview with a text-based PDF and check that five questions load.
3. Test the camera and audio bars. Start the interview, type an answer and wait for the save confirmation.
4. Request a follow-up, record a second answer, stop recording and verify that transcription and saving finish.
5. End the interview, expand both feedback entries and compare their ratings to the average. Reopen the report from the dashboard.
6. In a separate test, refresh the same tab, check timer restoration and verify that a failed save can be retried. Use sample data because these calls create real rows and consume provider usage.

| Symptom | What to check |
| --- | --- |
| Sign-in loop | Clerk keys, sign-in URL, redirect settings and the active browser session. |
| Empty history or failed query | Current primary email, Neon target, database availability, and both table definitions. |
| PDF parsing failed | Text-selectable PDF, Node version, canvas installation and PDF.js worker version. |
| Silent recording | Browser permissions, selected input device, live visualizer and the transcribe response. Try a typed answer to isolate the speech step. |
| Generation failed | Gemini key, model access, quota and the generate response. The client expects valid JSON with the required fields. |
| No feedback | Run the count query. Check the browser Network panel for transcription, generation and save results. A successful generation alone does not persist the answer. |
| Follow-up unavailable | Confirm the latest saved question matches the active question and the signed-in email owns the interview. Retry or finish with saved answers. |

Use the Next.js terminal for server errors and the browser Network panel for request status. Redact credentials, résumés, emails and transcripts before sharing logs.
