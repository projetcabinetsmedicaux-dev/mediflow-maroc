# MediFlow Maroc

`pnpm dev` lance Vite hors prévisualisation Make. Pour tester sans compte, ouvrir `/dashboard?demo=1` ou `/c/dr-amine-bennani?demo=1`. La démo est en mémoire et est réinitialisée au rechargement. Ne jamais saisir de données réelles dans Make.

## Déploiement Supabase

1. Sur un projet neuf, appliquer les fichiers sous `supabase/migrations/` dans l’ordre, ou utiliser `supabase db push` après avoir lié le projet avec la CLI. Tester avant la production. Si les tables existent déjà avec un autre schéma (par exemple `cabinets.working_hours` et `appointments.appointment_date`), ne pas appliquer ces scripts tels quels : adapter les RPC de disponibilité et de réservation à ce schéma avant le déploiement.
2. Sur un poste disposant d’un accès de déploiement au projet, exécuter `supabase login`, puis `supabase functions deploy mediflow-provision --project-ref <REFERENCE_DU_PROJET> --no-verify-jwt` depuis la racine du dépôt. Utiliser la même référence que le frontend. La fonction vérifie elle-même le jeton avec Supabase Auth et exige le rôle `super_admin` avant toute création ; l’option désactive uniquement la vérification historique de la passerelle. La clé de service reste côté Supabase, jamais dans Vite.
3. Créer le premier utilisateur de confiance dans **Authentication → Users**, puis exécuter dans l’éditeur SQL (en remplaçant l’UUID) :
   ```sql
   insert into public.profiles (id, role) values ('UUID_AUTH_DU_COMPTE', 'super_admin');
   ```
4. Se connecter via `/connexion` et créer un cabinet depuis `/super-admin`. Pour un compte secrétaire, créer son utilisateur dans Auth, puis créer un profil `secretary` avec le `cabinet_id` correspondant. Communiquer les accès initiaux de façon sécurisée.
5. Pour déployer le frontend ailleurs, définir `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (valeurs publiques) et configurer le serveur web pour rediriger les routes React vers `index.html`.

L’interface liste les offres sans prélèvement automatique. Les comptes d’essai sont créés par l’administrateur et la date d’expiration s’applique indépendamment du statut actif/suspendu. Le bouton PDF ouvre l’impression du navigateur, qui permet aussi d’enregistrer un PDF.

Dans `/super-admin`, le formulaire indique le message et le code renvoyés par Supabase. `NOT_FOUND` / HTTP 404 indique que la fonction n’est pas déployée sur le projet ciblé. Une erreur `PGRST202` à l’enregistrement indique que la RPC `provision_cabinet` est introuvable : vérifier que la migration a été appliquée au même projet.

La migration `202607220002_default_public_slots.sql` conserve les horaires déjà configurés. Sans horaires, les RPC proposent et valident des rendez-vous de 20 minutes de 09 h à 18 h, aujourd’hui et les six jours suivants en heure du Maroc. Les rendez-vous et blocages qui se chevauchent sont exclus. La page publique ne propose pas de disponibilités non confirmées par Supabase.

La migration `202607220003_public_directory_phone.sql` ajoute `cabinets.phone`, l’annuaire public limité aux champs d’affichage et la RPC de création avec `p_phone`. Appliquer la migration avant de redéployer `mediflow-provision`. Sur un projet disposant déjà du schéma `subscription_status` / `doctor_name`, l’annuaire lit directement `cabinets` ; vérifier que seul le numéro professionnel figure dans `phone` et que la politique de mise à jour autorise uniquement le cabinet habilité. Les aperçus de créneaux nécessitent toujours la RPC `public_slots`.

## Vérifications avant usage réel

- Vérifier les politiques RLS avec deux vrais comptes de test rattachés à des cabinets différents, un compte sans profil, un super-administrateur et un client anonyme. Tester la concurrence d’une réservation, le refus d’un créneau bloqué, l’expiration d’un abonnement et la traçabilité des dossiers.
- Activer une protection anti-abus et une limitation de débit serveur pour la réservation publique avant ouverture ; le contrôle de doublon ne protège pas contre les réservations massives. Revoir les paramètres Auth, MFA, la durée de vie des jetons et les accès opérateur. Le verrouillage d’inactivité côté interface ne remplace pas les contrôles serveur sur la durée de session.
- Définir la durée de conservation, les procédures d’exercice des droits et de gestion des incidents, les sauvegardes, les conditions d’hébergement et de transfert, et compléter les formalités CNDP applicables avant de traiter des données réelles.
