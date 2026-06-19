import { createDb, users, profiles } from "./index";

const db = createDb(
  process.env.DATABASE_URL ?? "postgresql://jd:jd_dev_password@localhost:5432/jd"
);

async function seed() {
  console.log("Seeding database...");

  const existing = await db.query.users.findFirst({
    where: (u, { eq }) => eq(u.email, "demo@example.com"),
  });

  if (existing) {
    console.log("Demo user already exists, skipping seed.");
    return;
  }

  const { hash } = await import("@node-rs/argon2");
  const passwordHash = await hash("password123");

  const [user] = await db
    .insert(users)
    .values({
      email: "demo@example.com",
      passwordHash,
      emailVerifiedAt: new Date(),
    })
    .returning();

  if (user) {
    await db.insert(profiles).values({
      userId: user.id,
      name: "Demo User",
      totalExperience: "2",
    });
  }

  console.log("Seed complete. Demo user: demo@example.com / password123");
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
