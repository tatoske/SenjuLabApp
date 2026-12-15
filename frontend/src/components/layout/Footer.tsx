import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="bg-sidebar text-sidebar-foreground">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-10 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <Link
          to="/"
          aria-label="Senju Lab, inicio"
          className="inline-flex items-center self-start rounded-xl bg-white/95 px-3.5 py-2 shadow-sm"
        >
          <img
            src="/images/senju-logo-horizontal.png"
            alt="Senju Laboratorio Creativo"
            className="h-9 w-auto object-contain"
          />
        </Link>

        <p className="text-sm text-sidebar-foreground/75">
          Impresión 3D · Cafetería · DND · Warhammer 40K
        </p>

        <p className="text-sm text-sidebar-foreground/75">© 2026 Senju Lab</p>
      </div>
    </footer>
  );
}
