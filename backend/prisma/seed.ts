import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Inicializa únicamente la configuración base; la aplicación arranca limpia en blanco.
  // La primera cuenta que se registre en /auth recibirá rol "admin" automáticamente.
  await prisma.storeConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      whatsappNumber: "573001234567",
    },
  });

  console.log("Base de datos limpia lista para primer uso.");
}

main()
  .catch((err) => {
    console.error("Error en seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
