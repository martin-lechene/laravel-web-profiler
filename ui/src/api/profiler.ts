import type {
  Profile,
  ProfileSummary,
  ProfilesResponse,
  ToolbarData,
} from "@/types/profiler";

declare global {
  interface Window {
    __PROFILER_BASE__?: string;
    __PROFILER_API__?: string;
  }
}

function getApiBase(): string {
  return window.__PROFILER_API__ ?? "/_profiler/api";
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const base = getApiBase();
  const response = await fetch(`${base}${path}`, {
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

export interface FetchProfilesParams {
  page?: number;
  per_page?: number;
  search?: string;
  method?: string;
  status?: string;
  limit?: number;
}

export function fetchProfiles(
  params?: FetchProfilesParams,
): Promise<ProfilesResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.per_page) searchParams.set("per_page", String(params.per_page));
  if (params?.search) searchParams.set("search", params.search);
  if (params?.method) searchParams.set("method", params.method);
  if (params?.status) searchParams.set("status", params.status);
  if (params?.limit) searchParams.set("limit", String(params.limit));

  const query = searchParams.toString();
  return apiFetch<ProfilesResponse>(`/profiles${query ? `?${query}` : ""}`);
}

export function fetchProfile(token: string): Promise<Profile> {
  return apiFetch<Profile>(`/profiles/${token}`);
}

export function purgeProfiles(): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/purge", { method: "DELETE" });
}

export function fetchToolbarData(token: string): Promise<ToolbarData> {
  return apiFetch<ToolbarData>(`/toolbar/${token}`);
}

export type { ProfileSummary, Profile, ToolbarData };
