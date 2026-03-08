import { Link, Outlet } from "react-router";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageToggle } from "@/components/shared/LanguageToggle";
import { ThemeToggle } from "@/components/shared/ThemeToggle";

function HeaderContent() {
  const { t } = useTranslation();

  return (
    <header className="h-10 sticky top-0 z-50 border-b border-[var(--sf-dark-border)] light:border-[var(--sf-gray-200)] bg-[var(--sf-black)] light:bg-[var(--sf-gray-100)] flex items-center px-4 gap-3">
      <Link
        to="/"
        className="flex items-center gap-2 font-bold text-sm shrink-0 text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)]"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <circle
            cx="12"
            cy="12"
            r="10"
            stroke="var(--sf-green)"
            strokeWidth="2"
          />
          <path
            d="M8 12h8M12 8v8"
            stroke="var(--sf-green)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <span className="hidden sm:inline">{t("nav.title")}</span>
      </Link>

      <div className="ml-auto flex items-center gap-1 shrink-0">
        <ThemeToggle />
        <LanguageToggle />
        <Link
          to="/"
          className="flex items-center gap-1.5 text-xs text-[var(--sf-dark-muted)] hover:text-[var(--sf-dark-text)] light:text-[var(--sf-gray-500)] light:hover:text-[var(--sf-gray-800)] transition-colors ml-1"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t("common.search")}</span>
        </Link>
      </div>
    </header>
  );
}

export default function Layout() {
  return (
    <div className="flex flex-col h-full bg-[var(--sf-dark-bg)] light:bg-white text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)]">
      <HeaderContent />
      <div className="flex-1 flex flex-col min-h-0">
        <Outlet />
      </div>
    </div>
  );
}
