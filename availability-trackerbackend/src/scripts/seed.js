import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "../lib/prisma.js";

async function main() {
  await prisma.meeting.deleteMany();
  await prisma.availability.deleteMany();
  await prisma.user.deleteMany();

  const hashed = await bcrypt.hash("password123", 12);

  // Admin
  await prisma.user.create({
    data: {
      id: uuidv4(),
      name: "Admin User",
      email: "admin@example.com",
      password: hashed,
      role: "ADMIN",
    }
  });

  // Mentors
  const mentors = [
    { name: "Sunder Pichai", email: "sunder@example.com", tags: ["Tech", "Big company", "Senior Developer"], description: "CEO of Google, former head of Chrome." },
    { name: "Satya Nadella", email: "satya@example.com", tags: ["Tech", "Big company", "Good communication"], description: "CEO of Microsoft, transformed company culture." },
    { name: "Sheryl Sandberg", email: "sheryl@example.com", tags: ["Non-tech", "Big company", "Good communication"], description: "Former COO of Meta, operations expert." },
    { name: "Patrick Collison", email: "patrick@example.com", tags: ["Tech", "Ireland", "Public company"], description: "CEO of Stripe, payment gateway pioneer." },
    { name: "Aman Gupta", email: "aman@example.com", tags: ["Non-tech", "India", "Good communication"], description: "CMO of boAt, marketing and branding guru." },
  ];

  for (const m of mentors) {
    await prisma.user.create({
      data: {
        id: uuidv4(),
        name: m.name,
        email: m.email,
        password: hashed,
        role: "MENTOR",
        tags: m.tags,
        description: m.description
      }
    });
  }

  // Users
  for (let i = 1; i <= 10; i++) {
    await prisma.user.create({
      data: {
        id: uuidv4(),
        name: `User ${i}`,
        email: `user${i}@example.com`,
        password: hashed,
        role: "USER",
        tags: i % 2 === 0 ? ["Tech", "Good communication"] : ["Non-tech", "Asks a lot of questions"],
        description: `Enthusiastic learner number ${i}`
      }
    });
  }

  console.log("Database seeded successfully.");
}

main().catch(e => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
