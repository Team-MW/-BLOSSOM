# BLOSSOM Coffee

Site vitrine de Blossom Coffee (Toulouse) : Vite + React + Tailwind, hébergé sur Vercel.

## Espace admin : modifier la carte

`/admin` permet de mettre en ligne une nouvelle image (JPG, PNG, WebP, AVIF) ou un PDF de la carte.
Le fichier remplace celui affiché dans la section « La Carte » du site, sans redéploiement (visible sous une minute environ).
Les anciennes versions sont conservées : on peut en remettre une en ligne ou la supprimer.
Tant qu'aucune carte n'a été uploadée (ou si le stockage est indisponible), le site affiche `src/assets/carte.png`.

- **Connexion** : [Clerk](https://clerk.com). Seules les adresses email vérifiées listées dans `ADMIN_EMAILS` ont accès.
- **Stockage** : [Vercel Blob](https://vercel.com/docs/vercel-blob) (store public), dossier `carte/`. La version la plus récente est celle affichée.

### Mise en place

1. **Clerk** : créer une application, puis dans *Configure → Restrictions*, passer les inscriptions en **Restricted** et créer dans *Users* le compte de la personne qui gère la carte.
2. **Vercel Blob** : dans le projet Vercel, *Storage → Create → Blob* (accès public), puis connecter le store au projet. `BLOB_READ_WRITE_TOKEN` est ajouté automatiquement.
3. **Variables d'environnement Vercel** (Production et Preview) :

   | Variable | Valeur |
   |---|---|
   | `VITE_CLERK_PUBLISHABLE_KEY` | Clé publique Clerk (`pk_…`) |
   | `CLERK_SECRET_KEY` | Clé secrète Clerk (`sk_…`) |
   | `ADMIN_EMAILS` | Emails autorisés, séparés par des virgules |
   | `BLOB_READ_WRITE_TOKEN` | Ajouté par Vercel à l'étape 2 |

4. Redéployer (la clé publique Clerk est intégrée au build).

### Structure

- `admin/index.html`, `src/admin/` : interface admin (bundle séparé du site public)
- `api/carte.ts` : `GET /api/carte`, la carte en ligne (public, cache CDN 60 s)
- `api/admin/carte.ts` : `GET` historique, `POST` remettre en ligne, `DELETE` supprimer (admin)
- `api/admin/upload.ts` : jeton d'upload direct navigateur → Vercel Blob (admin, 25 Mo max)
- `src/components/Menu.tsx` : affiche la carte en ligne, sinon l'image intégrée

## Développement

```bash
npm install
npm run dev      # site seul (sans les routes /api : la carte intégrée s'affiche)
vercel dev       # site + routes /api, avec les variables de .env.local (voir .env.example)
npm run build
npm run lint
```
