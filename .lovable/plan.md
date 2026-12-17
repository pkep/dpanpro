# Mise en ligne des fonctions modifiées

## Constat
J'ai comparé le code du projet avec ce qui répond en ligne (68 fonctions testées, sans rien déclencher).

- 66 fonctions répondent en ligne. Leur code n'a pas changé depuis leur dernier déploiement.
- 2 fonctions n'existent pas en ligne (réponse « introuvable ») alors que leur code est dans le projet depuis le 22-23 novembre :
  - `create-intervention-from` : crée une intervention à partir d'une autre.
  - `manual-escalate-intervention` : escalade manuelle d'une intervention.
- La mise en page commune des emails (`base-layout.ts`) et le modèle de candidature technicien ont été modifiés le 29 novembre, puis les 30 fonctions qui les utilisent ont été redéployées juste après. Aucun changement depuis.

## Étapes
1. Déployer `create-intervention-from` et `manual-escalate-intervention`.
2. Redéployer les 30 fonctions d'emails qui utilisent `base-layout.ts`, pour garantir qu'elles tournent bien sur la dernière version (liste ci-dessous).
3. Vérifier que chacune répond en ligne, avec une requête vide qui ne crée et n'envoie rien.
4. Corriger toute erreur de compilation qui bloquerait un déploiement, puis redéployer.

Aucune intervention créée, aucune escalade lancée, aucun email ni SMS envoyé pendant la vérification.

## Détails techniques
- Les deux nouvelles fonctions n'importent aucun fichier partagé (uniquement `std/http` et `supabase-js`) ; elles appellent d'autres fonctions par `fetch` avec la clé serveur.
- Vérification : `OPTIONS` (attendu 200) puis `POST {}` (attendu 400 sur champ manquant). Si une fonction n'a pas de validation d'entrée, je m'arrête à `OPTIONS` pour ne rien exécuter.
- Fonctions liées à `base-layout.ts` : affiliate-send-email, batch-technician-reconnect-reminders, campaign-send-email, capture-payment, notify-escalation-climbed-external, notify-escalation-climbed-internal, notify-manager-after-job-technician, notify-manual-dispatch, notify-new-intervention, notify-payment-authorized, notify-payment-required, notify-payout, notify-quote-modification, notify-scheduled-reminder, notify-status-change, notify-technician-application, notify-technician-assigned, notify-welcome-job-technician, process-dispute-refund, request-password-reset, send-b2b-invoice-email, send-cancellation-invoice, send-contact-email, send-invoice-email, send-quote-email, send-suspension-reminders, send-technician-arrival-reminder, send-technician-location-reminder, send-verification-email, send-welcome-admin-email.
- `batch-technician-reconnect-reminders` et `send-suspension-reminders` ne seront testées qu'en `OPTIONS` : un `POST` enverrait de vrais emails.

## Point d'attention
Ces deux fonctions, comme les autres, ne vérifient pas qui les appelle. C'est le sujet du plan de migration de la connexion, qui reste à décider séparément ; ce plan-ci n'y touche pas.
