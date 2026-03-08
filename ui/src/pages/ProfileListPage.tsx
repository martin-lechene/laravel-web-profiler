import { useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Search } from "lucide-react";
import { fetchProfiles, purgeProfiles } from "@/api/profiler";
import type { ProfileSummary } from "@/types/profiler";
import {
  SfTable,
  SfTableBody,
  SfTableCell,
  SfTableHead,
  SfTableHeader,
  SfTableRow,
} from "@/components/shared/SfTable";
import { SfBadge } from "@/components/shared/SfBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];
const STATUS_GROUPS = ["2xx", "3xx", "4xx", "5xx"];

function formatDate(ts: number) {
  const d = new Date(ts * 1000);
  return (
    d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }) +
    "\n" +
    d.toLocaleTimeString()
  );
}

type SortKey = keyof ProfileSummary;
type SortDir = "asc" | "desc";

const METHOD_VARIANTS: Record<string, "green" | "gray" | "yellow" | "red"> = {
  GET: "green",
  POST: "gray",
  PUT: "yellow",
  PATCH: "yellow",
  DELETE: "red",
  HEAD: "gray",
  OPTIONS: "gray",
};

export default function ProfileListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("");
  const [status, setStatus] = useState("");
  const [ip, setIp] = useState("");
  const [limit, setLimit] = useState("10");
  const [activeTab, setActiveTab] = useState<"http" | "console">("http");
  const [purgeOpen, setPurgeOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("time");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const { data, isLoading } = useQuery({
    queryKey: ["profiles", { search, method, status, limit }],
    queryFn: () =>
      fetchProfiles({ search, method, status, limit: Number(limit) }),
    refetchInterval: false,
  });

  const purgeMutation = useMutation({
    mutationFn: purgeProfiles,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["profiles"] });
      setPurgeOpen(false);
    },
  });

  const profiles = data?.profiles ?? [];

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const sorted = [...profiles].sort((a, b) => {
    const av = a[sortKey];
    const bv = b[sortKey];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    const cmp = av < bv ? -1 : av > bv ? 1 : 0;
    return sortDir === "asc" ? cmp : -cmp;
  });

  const filtered = sorted.filter((p) => !ip || (p.ip ?? "").includes(ip));

  const SortArrow = ({ col }: { col: SortKey }) =>
    sortKey === col ? (
      <span className="ml-0.5 opacity-70">{sortDir === "asc" ? "▲" : "▼"}</span>
    ) : null;

  return (
    <div className="flex h-full">
      {/* ─── Sidebar filters ─── */}
      <aside className="w-56 border-r border-[var(--sf-dark-border)] light:border-[var(--sf-gray-200)] bg-[var(--sf-dark-panel)] light:bg-[var(--sf-gray-50)] shrink-0 overflow-y-auto flex flex-col">
        <div className="p-3 space-y-3 flex-1">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
            {t("profile_list.filters")}
          </h2>

          {/* IP */}
          <fieldset className="space-y-1">
            <label className="text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
              {t("profile_list.ip")}
            </label>
            <input
              type="text"
              placeholder="127.0.0.1"
              value={ip}
              onChange={(e) => setIp(e.target.value)}
              className="w-full h-7 px-2 text-[12px] rounded-sm bg-[var(--sf-dark-surface)] light:bg-white border border-[var(--sf-dark-border)] light:border-[var(--sf-gray-300)] text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)] focus:outline-none focus:border-[var(--sf-green)] transition-colors"
            />
          </fieldset>

          {/* Method */}
          <fieldset className="space-y-1">
            <label className="text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
              {t("common.method")}
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full h-7 px-1.5 text-[12px] rounded-sm bg-[var(--sf-dark-surface)] light:bg-white border border-[var(--sf-dark-border)] light:border-[var(--sf-gray-300)] text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)] focus:outline-none focus:border-[var(--sf-green)]"
            >
              <option value="">{t("profile_list.all_methods")}</option>
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </fieldset>

          {/* Status */}
          <fieldset className="space-y-1">
            <label className="text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
              {t("common.status")}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full h-7 px-1.5 text-[12px] rounded-sm bg-[var(--sf-dark-surface)] light:bg-white border border-[var(--sf-dark-border)] light:border-[var(--sf-gray-300)] text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)] focus:outline-none focus:border-[var(--sf-green)]"
            >
              <option value="">{t("profile_list.all_statuses")}</option>
              {STATUS_GROUPS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </fieldset>

          {/* URL */}
          <fieldset className="space-y-1">
            <label className="text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
              {t("profile_list.url_contains")}
            </label>
            <input
              type="text"
              placeholder={t("profile_list.search_placeholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-7 px-2 text-[12px] rounded-sm bg-[var(--sf-dark-surface)] light:bg-white border border-[var(--sf-dark-border)] light:border-[var(--sf-gray-300)] text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)] focus:outline-none focus:border-[var(--sf-green)] transition-colors"
            />
          </fieldset>

          {/* Limit */}
          <fieldset className="space-y-1">
            <label className="text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
              {t("profile_list.limit")}
            </label>
            <select
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              className="w-full h-7 px-1.5 text-[12px] rounded-sm bg-[var(--sf-dark-surface)] light:bg-white border border-[var(--sf-dark-border)] light:border-[var(--sf-gray-300)] text-[var(--sf-dark-text)] light:text-[var(--sf-gray-800)] focus:outline-none focus:border-[var(--sf-green)]"
            >
              {["10", "25", "50", "100"].map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </fieldset>
        </div>

        {/* Bottom actions */}
        <div className="p-3 border-t border-[var(--sf-dark-border)] light:border-[var(--sf-gray-200)] space-y-2">
          <Dialog open={purgeOpen} onOpenChange={setPurgeOpen}>
            <DialogTrigger asChild>
              <button className="w-full flex items-center justify-center gap-1.5 h-7 text-[11px] font-semibold rounded-sm bg-[var(--sf-red)]/10 text-[var(--sf-red)] hover:bg-[var(--sf-red)]/20 transition-colors">
                <Trash2 className="h-3 w-3" />
                {t("profile_list.purge_all")}
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {t("profile_list.purge_confirm_title")}
                </DialogTitle>
                <DialogDescription>
                  {t("profile_list.purge_confirm_desc")}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPurgeOpen(false)}>
                  {t("common.cancel")}
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => purgeMutation.mutate()}
                  disabled={purgeMutation.isPending}
                >
                  {t("common.purge")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </aside>

      {/* ─── Main content ─── */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Tab bar */}
        <div className="flex items-center border-b border-[var(--sf-dark-border)] light:border-[var(--sf-gray-200)] bg-[var(--sf-dark-panel)] light:bg-white shrink-0">
          <button
            onClick={() => setActiveTab("http")}
            className={`px-4 py-2 text-[12px] font-semibold border-b-2 transition-colors ${
              activeTab === "http"
                ? "border-[var(--sf-green)] text-[var(--sf-green)]"
                : "border-transparent text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)] hover:text-[var(--sf-dark-text)] light:hover:text-[var(--sf-gray-700)]"
            }`}
          >
            {t("profile_list.http_requests")}
          </button>
          <button
            disabled
            className="px-4 py-2 text-[12px] font-semibold border-b-2 border-transparent text-[var(--sf-dark-muted)]/40 cursor-not-allowed"
          >
            {t("profile_list.console_commands")}
          </button>

          {/* Result count */}
          {!isLoading && (
            <span className="ml-auto pr-4 text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
              {filtered.length} {t("common.entries")}
            </span>
          )}
        </div>

        {/* Table area */}
        <div className="flex-1 overflow-auto">
          {isLoading ? (
            <div className="space-y-1 p-4">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full rounded-sm" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-400)]">
              <Search className="h-8 w-8 mb-3 opacity-30" />
              <p className="text-sm">{t("profile_list.empty")}</p>
            </div>
          ) : (
            <SfTable>
              <SfTableHeader>
                <SfTableRow className="hover:!bg-transparent">
                  <SfTableHead
                    className="w-16 cursor-pointer select-none"
                    onClick={() => handleSort("status_code")}
                  >
                    {t("common.status")}
                    <SortArrow col="status_code" />
                  </SfTableHead>
                  <SfTableHead className="w-28">
                    {t("profile_list.ip")}
                  </SfTableHead>
                  <SfTableHead
                    className="w-20 cursor-pointer select-none"
                    onClick={() => handleSort("method")}
                  >
                    {t("common.method")}
                    <SortArrow col="method" />
                  </SfTableHead>
                  <SfTableHead>{t("common.url")}</SfTableHead>
                  <SfTableHead
                    className="w-24 cursor-pointer select-none"
                    onClick={() => handleSort("duration")}
                  >
                    {t("common.duration")}
                    <SortArrow col="duration" />
                  </SfTableHead>
                  <SfTableHead
                    className="w-40 cursor-pointer select-none"
                    onClick={() => handleSort("time")}
                  >
                    {t("profile_list.date")}
                    <SortArrow col="time" />
                  </SfTableHead>
                  <SfTableHead className="w-24">
                    {t("profile_list.token")}
                  </SfTableHead>
                </SfTableRow>
              </SfTableHeader>
              <SfTableBody>
                {filtered.map((profile) => (
                  <SfTableRow
                    key={profile.token}
                    className="cursor-pointer"
                    onClick={() => void navigate(`/${profile.token}`)}
                  >
                    <SfTableCell>
                      <StatusBadge status={profile.status_code} />
                    </SfTableCell>
                    <SfTableCell className="font-mono text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
                      {profile.ip ?? "127.0.0.1"}
                    </SfTableCell>
                    <SfTableCell>
                      <SfBadge
                        variant={METHOD_VARIANTS[profile.method] ?? "gray"}
                      >
                        {profile.method}
                      </SfBadge>
                    </SfTableCell>
                    <SfTableCell className="font-mono text-[12px] truncate max-w-xs text-[var(--sf-dark-text)] light:text-[var(--sf-gray-700)]">
                      {(() => {
                        try {
                          return new URL(profile.url).pathname;
                        } catch {
                          return profile.url;
                        }
                      })()}
                    </SfTableCell>
                    <SfTableCell className="font-mono text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)]">
                      {(profile.duration ?? 0).toFixed(0)} ms
                    </SfTableCell>
                    <SfTableCell className="text-[11px] text-[var(--sf-dark-muted)] light:text-[var(--sf-gray-500)] whitespace-pre-line leading-tight">
                      {formatDate(profile.time)}
                    </SfTableCell>
                    <SfTableCell>
                      <a
                        href={`/${profile.token}`}
                        className="font-mono text-[11px] text-[var(--sf-link)] hover:underline"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          void navigate(`/${profile.token}`);
                        }}
                      >
                        {profile.token.slice(0, 6)}
                      </a>
                    </SfTableCell>
                  </SfTableRow>
                ))}
              </SfTableBody>
            </SfTable>
          )}
        </div>
      </div>
    </div>
  );
}
