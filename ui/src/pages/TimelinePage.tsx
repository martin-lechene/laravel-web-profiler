import { useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { fetchProfile } from "@/api/profiler";
import { Timeline } from "@/components/shared/Timeline";
import { Skeleton } from "@/components/ui/skeleton";
import type { TimeData } from "@/types/profiler";

export default function TimelinePage() {
  const { t } = useTranslation();
  const { token } = useParams<{ token: string }>();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", token],
    queryFn: () => fetchProfile(token!),
    enabled: !!token,
  });

  const timeData = profile?.collectors?.time as unknown as TimeData | undefined;

  // Convert events object to array
  const eventsArray = timeData?.events
    ? Object.entries(timeData.events).map(([name, event]) => ({
        name,
        ...event,
      }))
    : [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!profile) {
    return (
      <p className="text-muted-foreground">{t("profile.profile_not_found")}</p>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold">
        {t("timeline.request_timeline")}
      </h2>

      {eventsArray.length > 0 ? (
        <Timeline
          events={eventsArray}
          totalDuration={timeData?.duration_ms ?? 0}
        />
      ) : (
        <p className="text-sm text-muted-foreground">{t("timeline.no_data")}</p>
      )}
    </div>
  );
}
