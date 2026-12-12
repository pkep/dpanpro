# Migration de la connexion vers les comptes Lovable Cloud

## Ce que ça change, en clair
Aujourd'hui, le navigateur lit l'empreinte du mot de passe dans la table `users`, la compare lui-même, puis garde l'utilisateur dans le stockage du navigateur. Le serveur ne sait jamais qui est connecté, donc il ne peut rien protéger.

Après migration, c'est Lovable Cloud qui vérifie le mot de passe et délivre un jeton de session signé. La base et les fonctions savent qui appelle et avec quel rôle, ce qui permet enfin de fermer les accès (rôle admin, paiements, envois SMS/emails, candidatures).

Ce qui ne change pas pour les utilisateurs : mêmes écrans de connexion, inscription, mot de passe oublié, vérification d'email ; mêmes rôles (admin, manager, technicien, client, partenaire B2B).

Ce qui change pour eux : une seule fois, chaque compte existant doit redéfinir son mot de passe via un lien envoyé par email (les empreintes actuelles ne sont pas réutilisables par le nouveau système).

## Étapes
1. Activer la connexion email/mot de passe côté Lovable Cloud et la protection contre les mots de passe fuités (déjà active).
2. Relier chaque ligne `users` à un compte Cloud : même identifiant, création des comptes pour les utilisateurs existants, puis envoi d'un email « Définissez votre nouveau mot de passe ».
3. Réécrire `src/services/supabase/auth.service.ts` (connexion, inscription, déconnexion, session, mot de passe oublié, changement de mot de passe) sur le système de comptes Cloud. L'interface `IAuthService` reste identique, donc les écrans ne bougent pas.
4. Déplacer les rôles dans une table dédiée protégée, lue par une fonction serveur `has_role`, et retirer la possibilité d'écrire son propre rôle.
5. Fonctions serveur : chacune vérifie le jeton de l'appelant et son rôle avant d'agir (33 fonctions lisent déjà un en-tête d'autorisation, les autres sont à compléter). Les tâches planifiées gardent leur clé serveur.
6. Restreindre table par table : chacun ne voit et ne modifie que ses données ; admin/manager selon leurs droits.
7. Supprimer la colonne `password_hash` et les anciens jetons de réinitialisation maison une fois tout le monde migré.

## Et le mode Spring ?
Oui, ça reste simple, parce que le choix se fait déjà dans `src/services/factory.ts` : le mode Cloud utilise `auth.service.ts`, le mode Spring utilise `auth.spring.ts`, tous deux derrière la même interface `IAuthService`.

- `auth.spring.ts` n'est pas touché : Spring garde son propre mécanisme (identifiant + mot de passe vérifiés par le serveur Spring, qui renvoie son jeton).
- Seule règle à respecter : l'objet utilisateur renvoyé (id, email, rôle, etc.) garde la même forme dans les deux modes. C'est déjà le cas aujourd'hui.
- Le hash SHA-256 maison peut rester côté Spring si tu le souhaites, mais il faut que la vérification se fasse sur le serveur Spring, jamais dans le navigateur (sinon on retombe dans le même problème).
- Point d'attention : les deux modes n'auront plus les mêmes mots de passe. Un compte créé en mode Cloud n'existera pas automatiquement côté Spring, et inversement. À documenter dans le contrat API Spring.

## Risques et volume
- Gros chantier : connexion, toutes les règles d'accès aux tables, et une grande partie des fonctions serveur.
- Pendant la bascule, les utilisateurs doivent refaire leur mot de passe : prévoir un email clair et un créneau calme.
- À faire par lots, en vérifiant à chaque étape que admin, technicien, client et B2B fonctionnent encore.

## Détails techniques
- Session : `supabase.auth.signInWithPassword` / `signUp` / `resetPasswordForEmail` / `onAuthStateChange` ; fin de `localStorage.depanpro_user` comme source de vérité.
- Rôles : table `user_roles` (enum app_role) + fonction `has_role(auth.uid(), role)` SECURITY DEFINER ; suppression des politiques `WITH CHECK (true)`.
- Politiques : remplacer les `USING (true)` par `auth.uid()` / `has_role(...)`.
- Fonctions : `supabase.auth.getUser(token)` puis contrôle du rôle ou de la propriété de l'intervention ; les fonctions déclenchées par cron restent protégées par leur secret.
- Spring : aucun changement de `auth.spring.ts` ni de `IAuthService`.
