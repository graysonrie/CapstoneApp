"use client";

import { useState } from "react";
import { ArrowBigLeft, MoreHorizontal, Search, Sprout, UserMinus, UserPlus, Users } from "lucide-react";

import AnimatedButton from "@/components/generic/AnimatedButton";
import PointGridBg from "@/components/PointGridBg";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";

type User = {
  id: string;
  name: string;
  handle: string;
  level: number;
  rank: string;
};

const SAMPLE_USERS: User[] = [
  { id: "1", name: "Maya Chen", handle: "mayagrows", level: 18, rank: "Wildflower Wanderer" },
  { id: "2", name: "Alex Rivera", handle: "alexexplores", level: 12, rank: "Fern Finder" },
  { id: "3", name: "Sam Brooks", handle: "samblooms", level: 9, rank: "Sprout Scout" },
  { id: "4", name: "Jordan Lee", handle: "jordanoutside", level: 15, rank: "Fern Finder" },
  { id: "5", name: "Taylor Reed", handle: "trailbytaylor", level: 7, rank: "Sprout Scout" },
];

export default function FriendsPage() {
  const [friendIds, setFriendIds] = useState<string[]>(["1", "2", "3"]);
  const [view, setView] = useState<"friends" | "discover">("friends");
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  const users = SAMPLE_USERS.filter((user) => {
    const isFriend = friendIds.includes(user.id);
    const matchesView = view === "friends" ? isFriend : !isFriend;
    const matchesSearch = view === "friends"
      ? `${user.name} ${user.handle}`.toLowerCase().includes(query)
      : query !== "" && user.name.toLowerCase().includes(query);
    return matchesView && matchesSearch;
  });

  return (
    <>
      <PointGridBg />
      <header className="sticky top-4 z-20 mx-auto flex w-full max-w-md items-center gap-3 px-4">
        <AnimatedButton
          href="/home"
          size="icon"
          variant="defaultGlass"
          className="size-16 shrink-0 rounded-full"
          aria-label="Back to home"
        >
          <ArrowBigLeft aria-hidden className="size-8" />
        </AnimatedButton>
        <div className="flex min-w-0 flex-col gap-1 px-1">
          <h1 className="font-heading text-3xl font-semibold leading-tight">Friends</h1>
          <p className="text-sm text-muted-foreground">Explore together with your fellow Leaf Freaks</p>
        </div>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col gap-5 px-4 pb-8 pt-6">
        <div className="grid grid-cols-2 gap-2 rounded-full bg-muted/70 p-1" role="group" aria-label="Friends view">
          <Button type="button" variant={view === "friends" ? "secondary" : "ghost"} aria-pressed={view === "friends"} onClick={() => { setView("friends"); setSearch(""); }}>
            <Users aria-hidden /> My Friends
          </Button>
          <Button type="button" variant={view === "discover" ? "secondary" : "ghost"} aria-pressed={view === "discover"} onClick={() => { setView("discover"); setSearch(""); }}>
            <UserPlus aria-hidden /> Find People
          </Button>
        </div>

        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={view === "friends" ? "Search friends" : "Search people by name"}
            placeholder={view === "friends" ? "Search your friends..." : "Search by name..."}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-12 bg-card pl-12 shadow-sm ring-1 ring-foreground/10"
          />
        </div>

        <section className="flex flex-col gap-3" aria-labelledby="friends-list-heading">
          <div className="flex items-center justify-between gap-2">
            <h2 id="friends-list-heading" className="font-heading text-lg font-medium">
              {view === "friends" ? "My friends" : "Find people"}
            </h2>
            {(view === "friends" || query) && <span className="text-sm text-muted-foreground">{users.length} shown</span>}
          </div>
          {users.length === 0 ? (
            <Card size="sm" className="items-center gap-2 px-4 py-8 text-center shadow-lg">
              <Sprout aria-hidden className="size-8 text-primary" />
              <CardTitle>{query ? "No matches found" : view === "friends" ? "No friends yet" : "Search for people"}</CardTitle>
              <CardDescription>{query ? view === "friends" ? "Try a different name or username." : "Try a different name." : view === "friends" ? "Visit Find People to grow your circle." : "Enter a name to find someone."}</CardDescription>
            </Card>
          ) : (
            <ul className="flex flex-col gap-3">
              {users.map((user) => (
                <li key={user.id}>
                  <Card size="sm" className="gap-0 bg-card shadow-lg ring-1 ring-foreground/20 dark:ring-foreground/25">
                    <div className="flex items-center gap-3 px-4">
                      <Avatar className="size-12 shrink-0" aria-hidden>
                        <AvatarFallback className="bg-primary/20 font-heading text-foreground">
                          {user.name.split(" ").map((part) => part[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <CardTitle className="break-words">{user.name}</CardTitle>
                        <CardDescription className="truncate">@{user.handle}</CardDescription>
                        <p className="mt-1 text-xs text-muted-foreground">{user.rank} · Lv. {user.level}</p>
                      </div>
                      {view === "friends" ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label={`Manage ${user.name}`}>
                              <MoreHorizontal aria-hidden />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem variant="destructive" onSelect={() => setFriendIds((ids) => ids.filter((id) => id !== user.id))}>
                              <UserMinus aria-hidden /> Remove friend
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <Button variant="secondary" size="sm" aria-label={`Add ${user.name}`} onClick={() => setFriendIds((ids) => [...ids, user.id])}>
                          <UserPlus aria-hidden /> Add
                        </Button>
                      )}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}