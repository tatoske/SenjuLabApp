import { execSync } from "node:child_process";

function run(cmd, cwd = process.cwd()) {
  console.log(`> ${cmd} (${cwd})`);
  execSync(cmd, { cwd, stdio: "inherit" });
}

run("npx prisma generate", "backend");

if (process.env.DATABASE_URL) {
  run("npx prisma db push --skip-generate", "backend");
  run("npx tsx prisma/seed.ts", "backend");
} else {
  console.log("DATABASE_URL no definida en build; se omite prisma db push / seed.");
}

run("npm run build", "backend");
run("npm run build", "frontend");
