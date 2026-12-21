const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const teachers = await prisma.teacher.findMany({
    include: {
      user: {
        select: {
          id: true,
          name: true,
          username: true,
          role: true,
          status: true
        }
      },
      courses: {
        select: { id: true, name: true }
      }
    }
  });

  console.log(JSON.stringify(teachers, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
