import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="bg-sidebar text-sidebar-foreground">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-10 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <Link
          to="/"
          aria-label="Senju Lab, inicio"
          className="inline-flex items-center gap-3 self-start rounded-xl bg-card px-3 py-2 text-foreground shadow-sm"
        >
          <img
            src="/images/senju-lab-logo.jpeg"
            alt="Logo de Senju Lab"
            className="h-11 w-11 rounded-full border border-border bg-card object-cover"
          />
          <span className="font-display text-base font-bold tracking-[0.08em] text-foreground">
            SENJU <span className="text-plum">LAB</span>
          </span>
        </Link>

        <p className="text-sm text-sidebar-foreground/75">
          Impresión 3D · Cafetería · DND · Warhammer 40K
        </p>

        <p className="text-sm text-sidebar-foreground/75">© 2026 Senju Lab</p>
      </div>
    </footer>
  );
}
