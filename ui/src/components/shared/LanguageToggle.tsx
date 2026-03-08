import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function LanguageToggle() {
  const { i18n, t } = useTranslation();
  const currentLang = i18n.language?.startsWith("fr") ? "fr" : "en";

  function toggleLanguage() {
    i18n.changeLanguage(currentLang === "fr" ? "en" : "fr");
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleLanguage}
      aria-label={t("language.toggle")}
    >
      <span className="text-xs font-semibold">
        {currentLang === "fr" ? "FR" : "EN"}
      </span>
    </Button>
  );
}
