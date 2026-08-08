"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FileText,
  LayoutGrid,
  LogOut,
  Plus,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { cn, formatRelativeTime, getInitials, truncate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useChats } from "@/hooks/use-chats";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toaster";
import type { Profile } from "@/lib/types";

interface SidebarProps {
  profile: Profile | null;
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ profile, open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { chats } = useChats();
  const { toast } = useToast();
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const signOut = async () => {
    setIsSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    toast("Signed out", { variant: "success" });
    router.push("/");
    router.refresh();
  };

  const navItems = [
    { href: "/chat", label: "New chat", icon: Plus, active: pathname === "/chat" },
    { href: "/history", label: "Documents", icon: LayoutGrid, active: pathname.startsWith("/history") },
  ];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-background transition-transform duration-200 md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between px-4">
          <Link href="/chat" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold">Recovery AI</span>
          </Link>
          <button
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:text-foreground md:hidden"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3">
          <Link href="/chat" onClick={onClose}>
            <Button className="w-full justify-start gap-2" size="sm">
              <Plus className="h-4 w-4" />
              New chat
            </Button>
          </Link>
        </div>

        <nav className="mt-2 flex flex-col gap-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                  item.active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Separator className="my-3" />

        <div className="flex-1 overflow-y-auto px-3">
          <p className="mb-2 px-3 text-xs font-medium uppercase text-muted-foreground">
            Chat history
          </p>
          <div className="flex flex-col gap-0.5">
            {chats.length === 0 ? (
              <p className="px-3 py-2 text-xs text-muted-foreground">
                No conversations yet.
              </p>
            ) : (
              chats.map((chat) => (
                <Link
                  key={chat.id}
                  href={`/chat/${chat.id}`}
                  onClick={onClose}
                  className={cn(
                    "flex flex-col rounded-lg px-3 py-2 transition-colors hover:bg-accent",
                    pathname === `/chat/${chat.id}`
                      ? "bg-accent"
                      : "text-muted-foreground"
                  )}
                >
                  <span className="flex items-center gap-2 text-sm">
                    <FileText className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    <span className="truncate">{truncate(chat.title, 28)}</span>
                  </span>
                  <span className="pl-[22px] text-[10px] text-muted-foreground/70">
                    {formatRelativeTime(chat.updated_at)}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        <Separator />

        <div className="p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-accent">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={profile?.avatar_url ?? undefined} />
                  <AvatarFallback className="bg-primary/15 text-primary">
                    {getInitials(profile?.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <p className="truncate text-sm font-medium">
                    {profile?.full_name || "User"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {profile?.preferred_language === "bn" ? "Bangla" : "English"}
                  </p>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel>My account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled>
                <User className="h-4 w-4" />
                Profile settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={signOut} disabled={isSigningOut}>
                <LogOut className="h-4 w-4" />
                {isSigningOut ? "Signing out..." : "Sign out"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
    </>
  );
}
