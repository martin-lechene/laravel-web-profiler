import { Navigate } from "react-router";
import { useProfile } from "@/pages/ProfileLayout";
import { COLLECTOR_CONFIG } from "@/lib/collectors";

export default function DefaultPanelRedirect() {
  const profile = useProfile();
  const collectors = profile.collectors ?? {};

  // Prefer "request", otherwise first available by COLLECTOR_CONFIG order
  const firstPanel =
    "request" in collectors
      ? "request"
      : (Object.keys(COLLECTOR_CONFIG).find((name) => name in collectors) ??
        Object.keys(collectors)[0]);

  if (!firstPanel) return null;

  return <Navigate to={firstPanel} replace />;
}
