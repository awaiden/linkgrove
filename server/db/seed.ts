import { eq } from "drizzle-orm";
import { auth } from "../auth";
import { analyticsEvents, db, links, profiles, user } from "./index";

const DEMO_EMAIL = "demo@linkgrove.local";
const DEMO_PASSWORD = "DemoPass123!";
const DEMO_NAME = "Alex Rivera";
const DEMO_USERNAME = "demo";

const DEMO_LINKS = [
  {
    title: "Personal Website & Essays",
    url: "https://example.com/essays",
    clickCount: 48,
    sortOrder: 0,
  },
  {
    title: "Open-Source Starter Kit on GitHub",
    url: "https://github.com",
    clickCount: 39,
    sortOrder: 1,
  },
  {
    title: "Latest YouTube Deep Dive",
    url: "https://youtube.com",
    clickCount: 27,
    sortOrder: 2,
  },
  {
    title: "Weekly Builder Newsletter",
    url: "https://example.com/newsletter",
    clickCount: 19,
    sortOrder: 3,
  },
  {
    title: "Book a 15-min Intro Chat",
    url: "https://cal.com",
    clickCount: 11,
    sortOrder: 4,
  },
] as const;

async function ensureDemoUser() {
  const [existingUser] = await db.select().from(user).where(eq(user.email, DEMO_EMAIL));
  if (existingUser) {
    return existingUser;
  }

  const res = await auth.api.signUpEmail({
    body: {
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      name: DEMO_NAME,
    },
  });

  if (!res?.user) {
    throw new Error("Failed to create demo user via Better Auth");
  }

  return res.user;
}

export async function seedDemoProfile(): Promise<void> {
  const [existingProfile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, DEMO_USERNAME));

  if (existingProfile) {
    console.log("[seed] Demo profile /demo already exists — skipping.");
    return;
  }

  const demoUser = await ensureDemoUser();

  const [userOwnedProfile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, demoUser.id));

  if (userOwnedProfile) {
    console.log(`[seed] Demo user already owns /${userOwnedProfile.username} — skipping.`);
    return;
  }

  const [createdProfile] = await db
    .insert(profiles)
    .values({
      userId: demoUser.id,
      username: DEMO_USERNAME,
      displayName: DEMO_NAME,
      bio: "Design engineer, indie maker & open-source builder. Sharing tools, essays, and starter kits.",
      theme: "emerald",
      buttonStyle: "pill",
      socials: {
        github: "https://github.com",
        x: "https://x.com",
        youtube: "https://youtube.com",
        website: "https://example.com",
      },
      viewCount: 142,
    })
    .returning();

  const createdLinks = await db
    .insert(links)
    .values(
      DEMO_LINKS.map((item) => ({
        profileId: createdProfile.id,
        title: item.title,
        url: item.url,
        sortOrder: item.sortOrder,
        isActive: true,
        clickCount: item.clickCount,
      })),
    )
    .returning();

  const now = new Date();
  const dailyVolumes = [
    { daysAgo: 6, views: 14, clicks: 8 },
    { daysAgo: 5, views: 18, clicks: 11 },
    { daysAgo: 4, views: 16, clicks: 9 },
    { daysAgo: 3, views: 24, clicks: 15 },
    { daysAgo: 2, views: 21, clicks: 13 },
    { daysAgo: 1, views: 28, clicks: 18 },
    { daysAgo: 0, views: 21, clicks: 12 },
  ];

  const eventsToInsert: Array<typeof analyticsEvents.$inferInsert> = [];
  for (const dayBucket of dailyVolumes) {
    const baseTime = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - dayBucket.daysAgo, 12),
    );
    for (let i = 0; i < dayBucket.views; i++) {
      eventsToInsert.push({
        profileId: createdProfile.id,
        eventType: "view",
        referrer: i % 3 === 0 ? "https://x.com" : "https://github.com",
        createdAt: new Date(baseTime.getTime() + i * 60_000),
      });
    }
    for (let i = 0; i < dayBucket.clicks; i++) {
      const targetLink = createdLinks[i % createdLinks.length];
      eventsToInsert.push({
        profileId: createdProfile.id,
        linkId: targetLink?.id ?? null,
        eventType: "click",
        referrer: "https://linkgrove.local/demo",
        createdAt: new Date(baseTime.getTime() + i * 90_000),
      });
    }
  }

  await db.insert(analyticsEvents).values(eventsToInsert);

  console.log(
    `[seed] Created /demo profile (${DEMO_EMAIL} / ${DEMO_PASSWORD}) with ${createdLinks.length} links.`,
  );
}

if (import.meta.main) {
  seedDemoProfile()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("[seed] Failed:", err);
      process.exit(1);
    });
}
