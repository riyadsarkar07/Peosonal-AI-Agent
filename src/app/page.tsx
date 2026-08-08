import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  FileText,
  ImageUp,
  Languages,
  Mail,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  UserRoundCog,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const PLATFORMS = [
  "Facebook",
  "Instagram",
  "Meta Business",
  "Meta Ads",
  "Business Manager",
  "YouTube",
  "Google",
  "Gmail",
  "AdSense",
  "Play Console",
  "Copyright",
  "Trademark",
  "Monetization",
  "Appeals",
];

const FEATURES = [
  {
    icon: MessagesSquare,
    title: "Smart AI chat",
    description:
      "Ask anything about disabled, hacked or restricted accounts. Recovery AI answers like an expert recovery specialist.",
  },
  {
    icon: ImageUp,
    title: "Understand your screenshots & files",
    description:
      "Upload screenshots, emails or PDF notices. OCR extracts the platform, error, case ID, reference number and required action automatically.",
  },
  {
    icon: FileText,
    title: "Professional documents",
    description:
      "Generate appeals, Additional Information, email replies and client updates that are truthful and submission-ready.",
  },
  {
    icon: Languages,
    title: "English & Bangla",
    description:
      "Type in English or Bangla. Recovery AI auto-detects your language and responds naturally.",
  },
  {
    icon: UserRoundCog,
    title: "Smart mode routing",
    description:
      "Recovery AI decides whether you need an answer, a guide, an appeal or a reply — and only generates what you actually need.",
  },
  {
    icon: ShieldCheck,
    title: "Official recovery only",
    description:
      "We never assist with hacking, bypassing security, fake documents or impersonation. Only official, legitimate recovery paths.",
  },
];

const STEPS = [
  {
    step: "1",
    title: "Describe your issue",
    description:
      "Tell Recovery AI what happened — disabled account, hacked account, policy notice or support email.",
  },
  {
    step: "2",
    title: "Upload evidence",
    description:
      "Attach the screenshot, email or PDF notice. The OCR pipeline reads it and pulls out the important details.",
  },
  {
    step: "3",
    title: "Get a recovery plan",
    description:
      "Receive official steps, a professional appeal, Additional Information or a reply — ready to submit.",
  },
];

export default async function LandingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/chat");

  return (
    <div className="min-h-dvh bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold">Recovery AI</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm">
                Get started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-4 pb-16 pt-20 text-center">
        <Badge variant="secondary" className="mb-4">
          AI-powered account recovery assistant
        </Badge>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
          Recover your account the{" "}
          <span className="text-primary">official way</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
          Understand platform issues, read your notices, and generate
          professional appeals, Additional Information and replies — in English
          or Bangla.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/register">
            <Button size="lg" className="w-full sm:w-auto">
              Start chatting
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              Sign in
            </Button>
          </Link>
        </div>

        <div className="mx-auto mt-12 flex max-w-3xl flex-wrap items-center justify-center gap-2">
          {PLATFORMS.map((p) => (
            <Badge key={p} variant="outline" className="text-xs">
              {p}
            </Badge>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center text-3xl font-semibold">
            Everything you need to recover accounts
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-muted-foreground">
            A ChatGPT-style experience built specifically for account recovery.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-border bg-card p-6"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {f.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-semibold">How it works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.step} className="relative rounded-2xl border border-border bg-card p-6">
              <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {s.step}
              </span>
              <h3 className="font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {s.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-2xl font-semibold">
            Honest help, only through official channels
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            Recovery AI never invents facts, never fabricates evidence, and
            never assists with hacking or bypassing security. Every appeal and
            document is built only from the truthful information you provide.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link href="/register">
              <Button size="lg">
                Get started for free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            <span>Recovery AI</span>
          </div>
          <p>
            This tool assists with legitimate account recovery only. Recovery
            is never guaranteed.
          </p>
        </div>
      </footer>
    </div>
  );
}
