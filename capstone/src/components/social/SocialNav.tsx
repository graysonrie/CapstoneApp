"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sprout, Trophy, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const sections = [
  { label: "Friends", icon: Users, href: "/social/friends" },
  { label: "Community", icon: Sprout, href: "/social/recent_finds" },
  { label: "Leaderboard", icon: Trophy, href: "/social/leaderboard" },
] as const;

export default function SocialNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Social sections"
      className="fixed inset-x-0 bottom-0 z-50 mx-auto mb-[max(1rem,env(safe-area-inset-bottom))] w-[calc(100%-2rem)] max-w-md rounded-full border border-border bg-background/90 p-1 shadow-lg backdrop-blur-sm"
    >
      <ul className="flex items-stretch">
        {sections.map(({ label, icon: Icon, href }) => {
          const isActive = href !== null && (pathname === href || pathname.startsWith(`${href}/`));
          const content = (
            <>
              <Icon className="size-5" aria-hidden />
              <span>{label}</span>
            </>
          );

          return (
            <li key={label} className="min-w-0 flex-1">
              {href ? (
                <Button
                  asChild
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn("h-16 w-full flex-col gap-1 px-1 text-xs", !isActive && "text-muted-foreground")}
                >
                  <Link href={href} aria-current={isActive ? "page" : undefined}>
                    {content}
                  </Link>
                </Button>
              ) : (
                <Button
                  disabled
                  variant="ghost"
                  aria-label={`${label} (coming soon)`}
                  className="h-16 w-full flex-col gap-1 px-1 text-xs"
                >
                  {content}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}