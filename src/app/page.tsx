import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  FileSearch,
  ListChecks,
  MessageSquareText,
  Radar,
  ShieldCheck,
} from "lucide-react";
import { HomeNav } from "@/components/HomeNav";

const HERO_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260328_105406_16f4600d-7a92-4292-b96e-b19156c7830a.mp4";

const FEATURES = [
  {
    number: "01",
    title: "Quote-Lock™ Verifier",
    description:
      "Every confirmed or unclear requirement is deterministically checked character-for-character against the original client message. Quotes that cannot be verified are automatically flagged for manual review.",
    icon: ShieldCheck,
  },
  {
    number: "02",
    title: "Ambiguity Radar",
    description:
      "Combines AI analysis with a deterministic vague-word scanner to highlight subjective phrases like “modern”, “simple”, “asap”, and “reasonable” directly inside the client’s raw wording.",
    icon: Radar,
  },
  {
    number: "03",
    title: "Honesty-First Brief & Priority Composer",
    description:
      "Generates an editable draft brief built strictly from verified facts, a deliverables checklist, and prioritized client questions you can refine and copy in one click.",
    icon: ListChecks,
  },
];

const STEPS = [
  {
    step: "1",
    title: "Paste Raw Message",
    description:
      "Drop in a messy WhatsApp chat, email, or DM — or load one of the built-in sample requests inside the workspace to see how CodeNova audits real ambiguity.",
    icon: MessageSquareText,
  },
  {
    step: "2",
    title: "Quote-Lock™ & Ambiguity Audit",
    description:
      "Requirements are separated into Confirmed, Unclear, and Missing buckets while vague phrases are highlighted inline with explanations of what needs clarification.",
    icon: FileSearch,
  },
  {
    step: "3",
    title: "Edit & Copy to WhatsApp/Email",
    description:
      "Adjust the draft brief, deliverables checklist, and question priorities directly in the browser, then copy them straight back to your client before quoting.",
    icon: ClipboardCheck,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero Section */}
      <section className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-black">
        <video
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          src={HERO_VIDEO_URL}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-black/45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black via-black/75 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 to-transparent"
        />

        <HomeNav />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-5 pb-16 pt-10 sm:px-8 sm:pb-20 sm:pt-12">
          {/* Center Hero Stack */}
          <div className="my-auto flex flex-col items-center py-14 text-center sm:py-16">
            <h1 className="max-w-5xl text-5xl font-semibold leading-[0.98] tracking-tighter text-white sm:text-7xl lg:text-[6.25rem]">
              <span className="block">Never Guess</span>
              <span className="mt-1 block">
                <span className="shiny-text">Client Scope.</span>
              </span>
            </h1>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/workspace"
                className="group inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white px-7 py-3.5 text-sm font-semibold text-black shadow-[0_0_32px_rgba(100,206,251,0.22)] transition-all duration-300 hover:border-[#64CEFB] hover:bg-[#64CEFB] hover:shadow-[0_0_40px_rgba(100,206,251,0.45)]"
              >
                Open Audit Workspace
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Subtle bottom scroll cue */}
          <div className="flex items-center justify-center">
            <a
              href="#features"
              className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/50 transition-colors hover:text-[#64CEFB]"
            >
              Explore how CodeNova verifies scope
            </a>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="relative border-t border-white/10 bg-black py-24 sm:py-28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-[#64CEFB]/[0.06] blur-[120px]"
        />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-14 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#64CEFB]">
                Core Verification Stack
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tighter text-white sm:text-5xl">
                Built to catch guesswork before you quote.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-zinc-400">
              Every claim stays tied to verbatim wording, while unstated
              decisions stay honestly marked as missing or unclear.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="group relative flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-7 backdrop-blur-md transition-colors duration-300 hover:border-[#64CEFB]/40 hover:bg-white/[0.05]"
                >
                  <div className="mb-6 flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#64CEFB]/25 bg-[#64CEFB]/10 text-[#64CEFB]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs text-zinc-500">
                      {feature.number}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="border-t border-white/10 bg-zinc-950/60 py-24 sm:py-28"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-14 text-center">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#64CEFB]">
              Workflow
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tighter text-white sm:text-5xl">
              From raw chat to clear scope in three steps.
            </h2>
          </div>

          <div className="relative grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative flex flex-col rounded-2xl border border-white/10 bg-zinc-950/80 p-7 backdrop-blur-md"
                >
                  <div className="mb-5 flex items-center gap-3">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#64CEFB]/40 bg-[#64CEFB]/10 font-mono text-xs font-semibold text-[#64CEFB]">
                      {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-zinc-400" />
                    {idx < STEPS.length - 1 && (
                      <ArrowRight
                        aria-hidden="true"
                        className="ml-auto hidden h-4 w-4 text-white/20 md:block"
                      />
                    )}
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-14 flex justify-center">
            <Link
              href="/workspace"
              className="group inline-flex items-center gap-2.5 rounded-full border border-[#64CEFB]/40 bg-[#64CEFB]/10 px-7 py-3.5 text-sm font-semibold text-[#64CEFB] backdrop-blur-md transition-all duration-300 hover:border-[#64CEFB] hover:bg-[#64CEFB] hover:text-black"
            >
              Open Audit Workspace
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 text-center sm:flex-row sm:px-8 sm:text-left">
          <p className="text-xs text-zinc-400">
            No login &bull; No database &bull; Drafts stay in your browser
            localStorage
          </p>
          <p className="text-xs text-zinc-500">
            Built by{" "}
            <span className="font-medium text-white/80">Team CodeNova</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
