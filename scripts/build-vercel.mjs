import { execSync } from "node:child_process";

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}

run("npm --prefix backend run prisma:generate");

if (process.env.DATABASE_URL) {
  run("npm --prefix backend exec -- prisma db push --skip-generate");
  run("npm --prefix backend exec -- tsx prisma/seed.ts");
} else {
  console.log("DATABASE_URL no definida en build; se omite prisma db push / seed.");
}

run("npm --prefix backend run build");
run("npm --prefix frontend run build");
