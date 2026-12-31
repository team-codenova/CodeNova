# CodeNova

> **Never Guess Client Scope.**
>
> An AI-powered client brief auditing workspace that turns messy, ambiguous client messages into structured, verifiable project scopes in seconds.

## Live Deployment

* **Production App: https://codenova-lemon.vercel.app/
* **Quick Test:** Click **Open Audit Workspace** → click **Load: Crumb & Co Bakery** → hit **Analyze Brief**.

## The Problem

Agencies, freelancers, and product teams routinely receive unstructured client briefs via email, Slack, or WhatsApp. Hidden ambiguities, missing constraints, and unverified assumptions lead to scope creep, missed deadlines, and costly rework.

## The Solution

**CodeNova** audits raw client briefs using structured AI extraction and instantly separates what is **confirmed**, what is **unclear**, and what is **missing**—while locking every extracted requirement to its exact source quote.

## Key Features

* **3-Bucket Scope Extraction:** Automatically categorizes client input into **Confirmed**, **Unclear**, and **Missing** requirements.
* **Quote-Lock™:** Anchors extracted scope items directly to verbatim quotes from the original client brief for zero-hallucination verification.
* **Ambiguity Radar:** Flags vague language, hidden risks, and undefined boundaries before work begins.
* **Actionable Outputs:** Automatically generates a structured **Draft Brief**, **Deliverables Checklist**, and **Client Follow-Up Questions**.
* **One-Click Export:** Instantly copy the **Draft Brief** or **Client Questions** to send straight back to the client.
* **Built-In Demo Sample:** Includes the one-click **Crumb & Co Bakery** sample brief for instant testing.
* **Polished Glassmorphism UI:** Features an animated liquid/smoke backdrop, glassmorphic audit workspace, and custom CodeNova burst interaction.

## Tech Stack

| Layer | Technology |
| ----- | ----- |
| **Framework** | Next.js (App Router) |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS + Custom Glassmorphism & Animations |
| **AI Analysis** | Server-side `POST /api/analyze` route (Adaption API) |
| **Deployment** | Vercel |

## Project Structure

```text
CodeNova/
├── src/
│   ├── app/
│   │   ├── api/analyze/route.ts   # Server-side AI brief analysis endpoint
│   │   ├── workspace/page.tsx     # Main Audit Workspace UI
│   │   ├── page.tsx               # Landing Page
│   │   ├── layout.tsx             # Root layout
│   │   └── globals.css            # Global styles & animations
│   ├── components/                # Modular UI components
│   └── lib/                       # Prompting, schemas & helper utilities
├── next.config.ts
└── package.json
```

## Getting Started (Local Development)

### 1. Clone the repository

```bash
git clone https://github.com/team-codenova/CodeNova.git
cd CodeNova
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
ADAPTION_API_KEY=your_api_key_here
ADAPTION_BASE_URL=your_base_url_here
ADAPTION_MODEL=your_model_id_here
```

### 4. Run the development server

```bash
npm run dev
```

Open <http://localhost:3000> in your browser.

## Team

Built with focus and precision by **Team CodeNova** (`team-codenova/CodeNova`).
