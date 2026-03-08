# Plan : Supprimer le panneau Ajax de la toolbar + Compatibilité API Platform

## Contexte

La toolbar du profiler Laravel affiche un panneau "Ajax" qui intercepte les requêtes fetch/XHR et liste les sous-requêtes avec leur X-Debug-Token. Le problème :

1. **Le panneau "Ajax" est confus** — il affiche "Ajax" en permanence même sans requêtes, l'utilisateur ne comprend pas son utilité. Le label est vague, le badge "0" inutile.
2. **Compatibilité API Platform** — le middleware PHP envoie déjà `X-Debug-Token` et `X-Debug-Token-Link` sur toutes les réponses (JSON inclus) et profile toutes les requêtes. Mais il n'y a pas d'UX pour exploiter ça depuis un client API (Postman, curl, frontend SPA).

**Ce que fait Symfony** : pas de panneau "Ajax" affiché tel quel. La toolbar Symfony intercepte les XHR/fetch et met à jour dynamiquement tous les blocs de la toolbar (temps, mémoire, queries, etc.) avec les données de la dernière requête Ajax. Le panneau Ajax n'est qu'une liste discrète de sous-requêtes cliquables, pas un bloc "Ajax" isolé.

## Approche

### 1. Supprimer le bloc "Ajax" de la toolbar

Retirer le bloc `sf-toolbar-block` contenant "Ajax" + badge du HTML dans `toolbar.js`. Le monkey-patching fetch/XHR reste en place car il est utile, mais les sous-requêtes seront intégrées dans un panneau existant ou simplement cachées.

### 2. Réintégrer les sous-requêtes dans le bloc Status (comme Symfony)

Ajouter la liste des sous-requêtes interceptées dans le dropdown du **bloc Status** (premier bloc de la toolbar). Quand une requête Ajax est interceptée :

- Le badge du compteur apparaît sur le bloc Status
- Le dropdown affiche la liste des sous-requêtes avec status + URL tronquée + lien vers le profiler

### 3. Améliorer la compatibilité API (headers déjà présents)

Le middleware envoie déjà les bons headers. On ajoute une section dans la doc/config pour expliquer comment exploiter le profiling API :

- Les headers `X-Debug-Token` et `X-Debug-Token-Link` sont dans chaque réponse API
- Le profil complet est accessible via `/_profiler/{token}`

Pas de modification PHP nécessaire — l'infrastructure est déjà en place.

---

## Fichiers modifiés

| Fichier                                         | Action                                                                                    |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `laravel-profiler/resources/toolbar/toolbar.js` | **Modifier** — Supprimer le bloc Ajax, intégrer les sous-requêtes dans le dropdown Status |

## Détail des modifications

### `toolbar.js`

1. **HTML** : Supprimer le bloc `<!-- AJAX -->` (lignes 597-609)
2. **HTML** : Ajouter dans le dropdown du bloc Status (`sf-toolbar-info`) une section pour les sous-requêtes :
   ```html
   <div
     class="sf-toolbar-ajax-requests"
     style="border-top: 1px solid #333; margin-top: 4px; padding-top: 4px;"
   >
     <div class="sf-toolbar-info-piece">
       <span class="sf-toolbar-info-muted">No AJAX requests</span>
     </div>
   </div>
   ```
3. **HTML** : Ajouter un badge compteur de sous-requêtes sur le bloc Status
4. **JS** : `_updateSubRequests()` cible le container dans le bloc Status au lieu du bloc Ajax supprimé
5. **CSS** : Supprimer les styles `.ajax-badge` inutilisés, garder les styles `.sf-toolbar-ajax-*`

## Vérification

1. Ouvrir `http://localhost:8000/` — la toolbar n'affiche plus de bloc "Ajax"
2. Depuis la page, faire une requête fetch vers une route profilée → le badge apparaît sur le bloc Status, le dropdown liste la sous-requête avec un lien vers son profil
3. Appeler `curl -i http://localhost:8000/api/users` → vérifier que les headers `X-Debug-Token` et `X-Debug-Token-Link` sont présents dans la réponse
4. Ouvrir le lien `X-Debug-Token-Link` → le profil complet est accessible
5. `bun run build` — pas d'erreur (toolbar.js n'est pas dans le build Vite, c'est un fichier inline PHP)
