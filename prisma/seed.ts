import { ProgramStatus, PrismaClient, RequirementGroup, RequirementOperator } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const bootstrapEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const bootstrapPassword = process.env.ADMIN_PASSWORD?.trim();
  if (bootstrapEmail && bootstrapPassword) {
    const existingAdmin = await prisma.adminUser.findUnique({
      where: { email: bootstrapEmail }
    });
    if (!existingAdmin) {
      await prisma.adminUser.create({
        data: {
          email: bootstrapEmail,
          name: "Admin",
          passwordHash: await bcrypt.hash(bootstrapPassword, 12),
          active: true
        }
      });
    }
  }

  const slug = "sample-cu-eng-com-2569-r3";
  const existing = await prisma.program.findUnique({ where: { slug } });
  if (existing) {
    await prisma.requirement.deleteMany({ where: { programId: existing.id } });
    await prisma.source.deleteMany({ where: { programId: existing.id } });
    await prisma.program.delete({ where: { id: existing.id } });
  }

  const program = await prisma.program.create({
    data: {
      slug,
      status: ProgramStatus.PUBLISHED,
      verified: true,
      verifiedAt: new Date(),
      verifiedBy: "seed",
      lastCheckedAt: new Date(),
      university: "Chulalongkorn University",
      faculty: "Engineering",
      programName: "Computer Engineering",
      round: "3",
      year: 2569,
      field: "STEM",
      description: "Sample seeded program",
      deadlineText: "สมัครภายใน 15 เมษายน 2569"
    }
  });

  await prisma.requirement.createMany({
    data: [
      {
        programId: program.id,
        group: RequirementGroup.MINIMUM,
        kind: "TGAT",
        operator: RequirementOperator.GTE,
        minValue: 50,
        isRequired: true,
        note: "ขั้นต่ำ TGAT"
      },
      {
        programId: program.id,
        group: RequirementGroup.SCORING,
        kind: "A_LEVEL:MATH1",
        operator: RequirementOperator.GTE,
        minValue: 35,
        weight: 40,
        isRequired: true
      }
    ]
  });

  await prisma.source.create({
    data: {
      programId: program.id,
      title: "ประกาศตัวอย่าง",
      url: "https://example.com/announcement.pdf",
      publishedAt: new Date("2026-01-10T00:00:00Z"),
      fetchedAt: new Date()
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
