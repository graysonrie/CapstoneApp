"""Populate the backend database with demo data by calling the running server's endpoints.

Requirements: the backend running in Dev mode (e.g. `cargo run` in this directory) and a
valid OpenAI key configured for it, since plant scans are identified through OpenAI.

XP, level, rank, collections, streaks and the leaderboard are all derived by the backend
from plant scans (+10 XP per new species, +20 for a matching daily plant). So instead of
writing those values directly, this script performs scans for each user, and uses the dev
clock (/dev/clock/advance) to spread them over past days. Everything stays consistent
with what the app computes itself.

Usage:
    python generate_demo_db.py [--base-url http://127.0.0.1:3001] [--erase] [--seed N]

Put preselected plant photos (.jpg/.jpeg/.png/.webp) in ./demo_images.
"""

import argparse
import mimetypes
import random
import sys
from pathlib import Path

import requests

IMAGES_DIR = Path(__file__).parent / "demo_images"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
DAY = 24 * 60 * 60
PASSWORD = "password"
PRIMARY_EMAIL = "testuser@test.com"

# scans: distinct images to scan (capped by how many images exist)
# span: how many days back the user's activity reaches
# streak: consecutive active days ending on `last_active` days ago
# Differing scan counts yield different XP, levels and ranks.
USERS = [
    dict(email=PRIMARY_EMAIL, first="Test", last="User", intent="Just for fun",
         scans=8,  span=12, streak=5, last_active=0),
    dict(email="alice.green@test.com", first="Alice", last="Green", intent="Just for fun",
         scans=6,  span=20, streak=9, last_active=0),
    dict(email="emma.willow@test.com", first="Emma", last="Willow", intent="Work or school",
         scans=10, span=26, streak=14, last_active=0),
    dict(email="carla.moss@test.com", first="Carla", last="Moss", intent="Gardening",
         scans=5,  span=16, streak=3, last_active=1),
    dict(email="dev.rivera@test.com", first="Dev", last="Rivera", intent="Just for fun",
         scans=4, span=10, streak=2, last_active=0),
    dict(email="frank.oakley@test.com", first="Frank", last="Oakley", intent="Gardening",
         scans=3, span=14, streak=1, last_active=4),
    dict(email="bob.fern@test.com", first="Bob", last="Fern", intent="Learning",
         scans=2, span=6, streak=1, last_active=2),
    dict(email="grace.ivy@test.com", first="Grace", last="Ivy", intent="Learning",
         scans=1, span=2, streak=1, last_active=1),
]


class Api:
    def __init__(self, base_url):
        self.base = base_url.rstrip("/")
        self.http = requests.Session()
        self.clock_offset_days = 0

    def request(self, method, path, token=None, **kwargs):
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        return self.http.request(
            method, self.base + path, headers=headers, timeout=180, **kwargs
        )

    def set_clock_day(self, day):
        """Moves the server clock to `day` days relative to now (negative = past)."""
        delta = (day - self.clock_offset_days) * DAY
        if delta:
            self.request("POST", "/dev/clock/advance", json={"seconds": delta}).raise_for_status()
        self.clock_offset_days = day

    def reset_clock(self):
        self.request("POST", "/dev/clock/reset").raise_for_status()
        self.clock_offset_days = 0

    def register(self, email):
        return self.request(
            "POST", "/auth/register/start", json={"email": email, "password": PASSWORD}
        )

    def login(self, email, bypass=True):
        # The bypass route isn't rate limited and works while the clock is shifted
        path = "/auth/login/bypass" if bypass else "/auth/login"
        resp = self.request("POST", path, json={"email": email, "password": PASSWORD})
        resp.raise_for_status()
        return resp.json()

    def complete_profile(self, token, user):
        self.request(
            "POST",
            "/user/profile/complete",
            token=token,
            json={
                "first_name": user["first"],
                "last_name": user["last"],
                "usage_intent": user["intent"],
            },
        ).raise_for_status()

    def scan(self, token, image):
        mime = mimetypes.guess_type(image.name)[0] or "image/jpeg"
        with image.open("rb") as f:
            return self.request(
                "POST", "/plant-scan", token=token, files={"image": (image.name, f, mime)}
            )


def find_images():
    IMAGES_DIR.mkdir(exist_ok=True)
    images = sorted(p for p in IMAGES_DIR.iterdir() if p.suffix.lower() in IMAGE_EXTENSIONS)
    if not images:
        sys.exit(f"No images found in {IMAGES_DIR}. Add some plant photos and re-run.")
    return images


def build_schedule(images):
    """Returns {day: [(user, image), ...]} with day <= 0 meaning days ago."""
    schedule = {}
    for user in USERS:
        count = min(user["scans"], len(images))
        picks = random.sample(images, count)

        last = -user["last_active"]
        streak_days = [last - i for i in range(user["streak"])]
        earlier = list(range(last - user["streak"], -user["span"] - 1, -1))
        extra = random.sample(earlier, min(len(earlier), max(0, count - len(streak_days))))
        # Every active day needs a scan, so keep only the most recent `count` days
        days = sorted(streak_days + extra)[-count:]

        for i, image in enumerate(picks):
            schedule.setdefault(days[i % len(days)], []).append((user, image))
        user["first_day"] = days[0]
    return schedule


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--base-url", default="http://127.0.0.1:3001")
    parser.add_argument("--erase", action="store_true", help="erase the database first")
    parser.add_argument("--seed", type=int, default=None)
    parser.add_argument("--max-scans", type=int, default=None,
                        help="scale every user's scans down so the total (OpenAI requests) stays near this")
    parser.add_argument("--dry-run", action="store_true",
                        help="only print the number of scans that would be made")
    args = parser.parse_args()

    if args.seed is not None:
        random.seed(args.seed)
    if args.max_scans:
        total = sum(u["scans"] for u in USERS)
        for u in USERS:
            u["scans"] = max(1, round(u["scans"] * args.max_scans / total))

    images = find_images()
    print(f"Using {len(images)} images from {IMAGES_DIR}")
    schedule = build_schedule(images)
    total = sum(len(v) for v in schedule.values())
    print(f"Planned scans (each is one OpenAI request): {total}")
    if args.dry_run:
        return

    api = Api(args.base_url)
    try:
        api.request("GET", "/ping").raise_for_status()
    except requests.RequestException as e:
        sys.exit(f"Cannot reach server at {args.base_url}: {e}")

    api.reset_clock()
    if args.erase:
        print("Erasing database...")
        api.request("POST", "/dev/erase-db").raise_for_status()

    # Register everyone just before their first activity so "joined" dates make sense
    oldest = min(schedule)
    for user in USERS:
        api.set_clock_day(user["first_day"] - 1)
        resp = api.register(user["email"])
        if resp.status_code >= 400:
            print(f"  register {user['email']}: {resp.status_code} {resp.text.strip()} (continuing)")
        token = api.login(user["email"])["access_token"]
        api.complete_profile(token, user)
        print(f"Created {user['email']}")
    api.set_clock_day(oldest)

    for day in sorted(schedule):
        api.set_clock_day(day)
        print(f"Day {day}:")
        tokens = {}
        for user, image in schedule[day]:
            token = tokens.setdefault(user["email"], api.login(user["email"])["access_token"])
            resp = api.scan(token, image)
            status = "ok" if resp.ok else f"FAILED {resp.status_code} {resp.text.strip()}"
            print(f"  {user['email']} scanned {image.name}: {status}")

    api.reset_clock()

    print("\nResulting state:")
    for user in USERS:
        token = api.login(user["email"])["access_token"]
        me = api.request("GET", "/user/me", token=token).json()
        rank, stats = me["rank"], me["stats"]
        print(
            f"  {user['email']}: level {rank['level']} {rank['name']} "
            f"({rank['xp']}/{rank['xp_to_next']} xp), {stats['scans']} scans, "
            f"{stats['unique_species']} species, {stats['streak_days']} day streak"
        )

    # Confirm the real login works for the primary user
    api.login(PRIMARY_EMAIL, bypass=False)
    print(f"\nDone. Log in with {PRIMARY_EMAIL} / {PASSWORD}")


if __name__ == "__main__":
    main()
