# Backend SOAP de gestion scolaire

Backend Node.js, Express et PostgreSQL exposé en SOAP 1.2. Le contrat WSDL est disponible à `http://localhost:3000/soap?wsdl`, les appels utilisent `POST http://localhost:3000/soap`, et `GET /health` vérifie que le serveur démarre.

Les opérations SOAP passent par les services métier, puis les repositories PostgreSQL. L’autorisation est vérifiée côté serveur pour chaque opération protégée ; masquer une page dans le frontend ne constitue pas le contrôle de sécurité.

## Installer et démarrer

Prérequis : Node.js 20 ou plus et PostgreSQL.

1. Démarrez PostgreSQL et créez `gestion_etudiants` dans pgAdmin (ou avec `createdb gestion_etudiants`).
2. Dans `backend/`, copiez `.env.example` en `.env` :

~~~powershell
Copy-Item .env.example .env
~~~

3. Modifiez `DATABASE_URL`, `ADMIN_EMAIL` et `ADMIN_PASSWORD`. Le mot de passe admin doit avoir au moins 12 caractères.
4. Installez les dépendances et initialisez le schéma :

~~~powershell
npm install
npm run db:setup
~~~

5. Démarrez le serveur :

~~~powershell
npm run dev
~~~

`npm run db:setup` crée les tables, applique les migrations SQL, ajoute les filières de départ définies dans `src/config/constants.js`, puis crée le premier compte administrateur. L’insertion des filières est idempotente et conserve les filières déjà présentes; le catalogue reste modifiable depuis l’application. Si l’administrateur existe déjà, son mot de passe n’est pas remplacé. Le serveur écoute sur le port 3000 par défaut. `PUBLIC_URL` définit l’adresse publiée dans le WSDL. `FRONTEND_URL` contient la liste des origines frontend autorisées.

Pour reconstruire le contrat après une modification de `src/scripts/generate-wsdl.js` :

~~~powershell
npm run wsdl:generate
~~~

## Permissions

| Rôle | Autorisations |
|---|---|
| `admin` | Gérer étudiants, enseignants, matières, affectations, notes et moyennes générales. |
| `enseignant` | Consulter les étudiants nécessaires à la saisie et gérer les notes/moyennes de ses matières affectées uniquement. L’affectation est revérifiée au backend pour chaque ajout, modification ou suppression de note. |
| `etudiant` | Consulter uniquement ses notes et sa moyenne générale, avec son statut d’admission (admis à partir de 10/20). |

`SeConnecter` vérifie le rôle choisi, l’e-mail et le mot de passe. Un jeton aléatoire de session est renvoyé au client ; seule son empreinte est enregistrée dans `app_sessions`. Les sessions expirent au bout de sept jours. Le frontend conserve le jeton en mémoire et se reconnecte après un rechargement.

Les fiches étudiant et enseignant créées depuis l’interface administrateur sont liées à un compte de connexion dans `app_users`. Les mots de passe sont hachés avec scrypt. Les enseignants ont un type de contrat `maitre_assistant`, `vacataire` ou `contractuel`. Chaque matière référence un enseignant responsable.

## Opérations SOAP principales

Le WSDL décrit les opérations de connexion/déconnexion, CRUD des étudiants, enseignants et matières, gestion des notes, consultation des notes d’un étudiant, consultation des notes d’un enseignant, et résultats/moyennes. Toutes les opérations protégées requièrent `sessionToken`. Les erreurs sont renvoyées comme SOAP Fault.

Le frontend configure son endpoint avec `VITE_SOAP_URL` (par défaut `http://localhost:3000/soap`). La configuration PostgreSQL est lue depuis `DATABASE_URL`.
