# Redesign UI → Symfony Web Profiler 7.x

## Context

L'UI actuelle du Laravel Profiler est fonctionnelle mais générique (header + tabs + cards shadcn). Le Symfony Web Profiler a un design distinctif et ergonomique : sidebar 220px, panels séparés, palette de gris neutres, tables pleine largeur, badges colorés inline, thème light/dark/system. L'objectif est de reproduire cette UX à l'identique tout en gardant notre stack React 19 + Tailwind v4 + shadcn/ui.

---

## Phase 1 — Fondations CSS + Thème (0 régression)

### 1.1 `src/index.css` — Variables Symfony + remapping shadcn

- Ajouter les CSS custom properties Symfony : `--sf-gray-50` à `--sf-gray-900`, `--sf-green: #059669`, `--sf-red: #E1244B`, `--sf-yellow-bg: #fcd55f`, `--sf-yellow-text: #413101`, `--sf-link: #1d4ed8`
- Remapper les variables shadcn (`--background`, `--foreground`, `--border`, etc.) vers les gris Symfony
- `@custom-variant dark (&:is(.theme-dark *), &:is(.dark *))` pour supporter les deux classes
- Font stack Symfony : `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- Font mono : `"JetBrains Mono", "Ubuntu Mono", ui-monospace`
- `--radius: 0.375rem` (6px — Symfony border-radius)

### 1.2 `src/components/shared/ThemeToggle.tsx` — 3 modes

- Type `"light" | "dark" | "system"`, cycle Sun → Moon → Monitor
- Applique `.theme-dark` + `.dark` (compat shadcn) sur `<html>`
- Mode system : écoute `prefers-color-scheme` via `matchMedia`
- Persist dans `localStorage("profiler-theme")`

---

## Phase 2 — Architecture Routing + Layout Sidebar

### 2.1 `src/lib/collectors.ts` (NOUVEAU) — Config centralisée

Extraire de `ProfileDetailPage.tsx` :

- `COLLECTOR_CONFIG` : label, icon (lucide), `getCount?` pour badges sidebar
- `PANEL_COMPONENTS` : mapping nom → composant React
- Ordre d'affichage : request, time, memory, query, log, route, event, exception, cache, mail, view, gate, http_client

### 2.2 `src/router.tsx` — Routes imbriquées

```
/                          → AppLayout > ProfileListPage
/:token                    → AppLayout > ProfileLayout > DefaultPanelRedirect
/:token/timeline           → AppLayout > ProfileLayout > TimelinePage  (AVANT :panel)
/:token/:panel             → AppLayout > ProfileLayout > PanelPage
```

`timeline` déclaré AVANT `:panel` pour éviter le conflit.

### 2.3 `src/components/Layout.tsx` — Header global (AppLayout)

```
┌──────────────────────────────────────────────────────────────┐
│  [Laravel Profiler logo]  ···  [Method badge] [Status] [URL truncated]  ···  [← Search]  │
│  h-14, sticky top-0 z-50, bg sf-gray-100 / dark:sf-gray-700                              │
└──────────────────────────────────────────────────────────────┘
<Outlet />
```

- Si pas de `token` dans l'URL (page liste) : afficher juste le logo
- Si `token` présent : afficher les infos profil depuis `useQuery(["profile", token])` en cache
- Lien "Search" à droite → retour à `/`

### 2.4 `src/pages/ProfileLayout.tsx` (NOUVEAU) — Sidebar + Outlet

```
┌──────────────┬─────────────────────────────────────────────┐
│   SIDEBAR    │   <Outlet />                                │
│   220px      │   padding 24px                              │
│   sticky     │                                             │
│   h-screen   │                                             │
│              │                                             │
│  Search ↗    │                                             │
│  ─────────   │                                             │
│  ● Request   │                                             │
│    Time      │                                             │
│    Memory    │                                             │
│    Queries   │   (panel content)                           │
│    Logs      │                                             │
│    Route     │                                             │
│    Events    │                                             │
│    ...       │                                             │
│  ─────────   │                                             │
│  ◷ Timeline  │                                             │
│              │                                             │
├──────────────┴─────────────────────────────────────────────┤
│  FOOTER: [token mono] ··· [ThemeToggle 3-mode]            │
└────────────────────────────────────────────────────────────┘
```

- Fetch profil via `useQuery(["profile", token])`
- Sidebar : items générés depuis `Object.keys(profile.collectors)` × `COLLECTOR_CONFIG`
- Active item : `border-l-4 border-[--sf-green]`, bg `sf-gray-100`
- Badge count : `getCount(collectorData)` si défini
- Responsive : `w-[50px] md:w-[220px]`, labels `hidden md:inline`
- Item Timeline en bas avec séparateur

### 2.5 `src/pages/PanelPage.tsx` (NOUVEAU)

- Lit `useParams().panel`, render `PANEL_COMPONENTS[panel]` ou `JsonPanel`
- Données depuis cache React Query `["profile", token]`
- Wrap dans `<PanelHeader>` avec titre + status

### 2.6 `src/pages/DefaultPanelRedirect.tsx` (NOUVEAU)

- Navigate vers `/:token/request` (ou premier collector disponible)

---

## Phase 3 — Composants Partagés Symfony-Style

### 3.1 `src/components/shared/SfBadge.tsx` (NOUVEAU)

- Variants : `green`, `red`, `yellow`, `gray`
- Style : `text-[12px] font-mono font-semibold rounded-[4px] px-[7px] py-[3px]`
- Couleurs exactes Symfony par variant

### 3.2 `src/components/shared/SfTable.tsx` (NOUVEAU)

Wrapper autour des primitives `<table>` native (pas shadcn) :

- Container : `rounded-[6px] overflow-hidden border w-full`
- Head : `text-[12px] uppercase tracking-wide bg-sf-gray-100`
- Row : `even:bg-sf-gray-50`, `border-b last:border-0`
- Cell : `px-[10px] py-2 text-[13px]`

### 3.3 `src/components/shared/SfMetrics.tsx` (NOUVEAU)

Barre horizontale de métriques (remplace les grilles de Cards) :

```
[ 42 queries ] [ 234.50ms total ] [ 2 slow ] [ 1 duplicate ]
```

- `SfMetricItem` : value (gros, bold) + label (petit, muted) + variant optionnel pour couleur
- `SfMetricsBar` : `flex gap-6 flex-wrap`

### 3.4 `src/components/shared/PanelHeader.tsx` (NOUVEAU)

Barre de statut en haut de chaque panel :

- Bordure gauche 6px colorée (vert 2xx, rouge 4xx/5xx, jaune 3xx)
- Titre du panel + badge status + méta info optionnelle
- `bg-sf-gray-50 dark:bg-sf-gray-800 p-4 rounded-[6px] mb-4`

### 3.5 `src/components/shared/StatusBadge.tsx` — Mise à jour

Adopter les couleurs exactes Symfony : `#059669` (2xx), `#E1244B` (5xx), `#fcd55f/#413101` (3xx/4xx)

---

## Phase 4 — ProfileListPage restyled

### `src/pages/ProfileListPage.tsx`

- Titre "Search" au lieu de "Profiler"
- Filtres : garder Input + Select mais avec style plus compact
- Table : migrer vers `SfTable` natif
- Colonnes : `#` (index), Token (mono tronqué), Method (badge coloré GET=vert, POST=bleu), Status, URL (pathname seulement), Duration, Date
- Token cliquable → navigate vers `/:token`
- Supprimer le wrapper `DataTable` générique, utiliser `SfTable` directement

---

## Phase 5 — Refonte des 14 Panels

**Pattern commun** : supprimer les `<Card>` wrappers, adopter `SfTable`/`SfMetrics`/`SfBadge`.

| Panel               | Changements clés                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **RequestPanel**    | Sous-tabs textuels (pas pill) : Request Headers \| Response Headers \| Cookies \| Session \| Route. Tables `SfTable`. |
| **QueryPanel**      | `SfMetricsBar` (4 métriques) + `SfTable` expandable. Backtrace en `sf-mono`. SQL dans `CodeViewer`.                   |
| **LogPanel**        | Entries avec `border-l-4` colorée par niveau. `SfBadge` pour level. Context expand.                                   |
| **TimePanel**       | `SfMetricItem` en grand pour duration. Timeline Recharts avec couleurs Symfony.                                       |
| **MemoryPanel**     | `SfMetricsBar` (peak + limit). Progress bar restyled.                                                                 |
| **RoutePanel**      | `SfTable` key-value. Middleware en `SfBadge` inline.                                                                  |
| **EventPanel**      | `SfTable` avec colonnes Event / Count / Listeners. `SfBadge` pour counts.                                             |
| **ExceptionPanel**  | `border-l-4 border-sf-red`. Class mono rouge. Stack trace `CodeViewer`.                                               |
| **CachePanel**      | `SfMetricsBar` (5 métriques). `SfTable` ops avec `SfBadge` type coloré.                                               |
| **MailPanel**       | `SfTable` expandable.                                                                                                 |
| **ViewPanel**       | `SfTable`. Data keys en petits `SfBadge`.                                                                             |
| **GatePanel**       | `SfTable`. Result : icône check/X colorée.                                                                            |
| **HttpClientPanel** | `SfTable`. Status : `StatusBadge`.                                                                                    |
| **JsonPanel**       | Supprimer Card. Fond `sf-gray-50`.                                                                                    |

---

## Phase 6 — Timeline + Finitions

### `src/pages/TimelinePage.tsx`

- Supprimer header redondant (les infos sont dans AppLayout)
- Supprimer bouton "Back to profile" (sidebar = navigation)
- Garder uniquement le chart Recharts

### Responsive

- Sidebar : `w-[50px] md:w-[220px]`, labels `hidden md:inline`
- Content : `min-w-0 overflow-x-auto` pour tables larges
- Header : items flex-wrap sur mobile

---

## Fichiers à créer

| Fichier                                 | Rôle                                           |
| --------------------------------------- | ---------------------------------------------- |
| `src/lib/collectors.ts`                 | COLLECTOR_CONFIG + PANEL_COMPONENTS centralisé |
| `src/pages/ProfileLayout.tsx`           | Sidebar + Outlet + Footer                      |
| `src/pages/PanelPage.tsx`               | Render panel actif                             |
| `src/pages/DefaultPanelRedirect.tsx`    | Redirect vers premier panel                    |
| `src/components/shared/SfBadge.tsx`     | Badge Symfony                                  |
| `src/components/shared/SfTable.tsx`     | Table Symfony                                  |
| `src/components/shared/SfMetrics.tsx`   | Métriques Symfony                              |
| `src/components/shared/PanelHeader.tsx` | Header de panel                                |

## Fichiers à modifier

| Fichier                                 | Changement                                |
| --------------------------------------- | ----------------------------------------- |
| `src/index.css`                         | Variables Symfony + remapping complet     |
| `src/router.tsx`                        | Routes imbriquées ProfileLayout/PanelPage |
| `src/components/Layout.tsx`             | Header global restyled                    |
| `src/components/shared/ThemeToggle.tsx` | 3 modes                                   |
| `src/components/shared/StatusBadge.tsx` | Couleurs Symfony                          |
| `src/pages/ProfileListPage.tsx`         | Style "Search" page                       |
| `src/pages/TimelinePage.tsx`            | Nettoyage header                          |
| `src/pages/ProfileDetailPage.tsx`       | Supprimé (remplacé par PanelPage)         |
| 14 panels dans `src/components/panels/` | Supprimer Cards, adopter Sf\*             |

## Fichiers supprimables

| Fichier                               | Raison                                                    |
| ------------------------------------- | --------------------------------------------------------- |
| `src/pages/ProfileDetailPage.tsx`     | Remplacé par ProfileLayout + PanelPage                    |
| `src/components/shared/DataTable.tsx` | Remplacé par SfTable (ProfileListPage n'en a plus besoin) |

---

## Vérification

1. `cd laravel-profiler/ui && bun run build` — doit compiler sans erreur
2. `cd profiler-testbed && php artisan serve` — démarrer le testbed
3. Visiter `http://127.0.0.1:8000/test/full` → vérifier toolbar visible
4. Visiter `http://127.0.0.1:8000/_profiler` → liste de profils style "Search"
5. Cliquer un profil → layout sidebar + panel Request par défaut
6. Naviguer entre panels via sidebar → chaque panel render correctement
7. Cliquer "Timeline" dans sidebar → chart Recharts visible
8. Toggle thème (light/dark/system) → transitions correctes
9. Responsive < 768px → sidebar collapse à icônes only
10. Vérifier tous les 13 collectors : Request, Time, Memory, Query, Log, Route, Event, Exception, Cache, Mail, View, Gate, HTTP Client
