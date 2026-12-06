# EduManager — démarrage local

Le frontend React communique avec le backend uniquement par SOAP 1.2. Le backend publie le contrat WSDL à `http://localhost:3000/soap?wsdl` et enregistre les comptes, sessions, étudiants, enseignants, matières et notes dans PostgreSQL. Les sessions sont conservées dans la base ; le jeton reste uniquement en mémoire dans le frontend, donc un rechargement de page demande une nouvelle connexion.

## 1. Installer et démarrer PostgreSQL

Installez PostgreSQL, puis démarrez le service Windows `postgresql-x64-...` depuis l’application **Services**. Dans pgAdmin, connectez-vous au serveur, ouvrez le Query Tool sur la base `postgres` et créez la base :

~~~sql
CREATE DATABASE gestion_etudiants;
~~~

Vous pouvez aussi créer la base avec `createdb gestion_etudiants` si l’outil PostgreSQL est dans votre `PATH`.

## 2. Configurer la base et lancer le backend

Dans PowerShell, depuis la racine du dépôt :

~~~powershell
cd backend
Copy-Item .env.example .env
~~~

Modifiez `backend/.env` avec vos identifiants PostgreSQL. Exemple :

~~~dotenv
DATABASE_URL=postgresql://postgres:VOTRE_MOT_DE_PASSE@localhost:5432/gestion_etudiants
ADMIN_EMAIL=admin@edumanager.com
ADMIN_PASSWORD=ChoisirUnSecretDe12!
FRONTEND_URL=http://localhost:5173,http://127.0.0.1:5173
~~~

`ADMIN_PASSWORD` doit contenir au moins 12 caractères. Créez les tables, appliquez les migrations et créez le premier compte administrateur :

~~~powershell
npm install
npm run db:setup
npm run dev
~~~

Gardez ce terminal ouvert. Vérifiez `http://localhost:3000/health` et consultez le contrat SOAP à `http://localhost:3000/soap?wsdl`.

## 3. Configurer et lancer le frontend

Ouvrez un deuxième terminal à la racine du dépôt :

~~~powershell
cd Frontend
Copy-Item .env.example .env
npm install
npm run dev
~~~

`Frontend/.env` doit contenir `VITE_SOAP_URL=http://localhost:3000/soap`. Ouvrez l’adresse Vite, normalement `http://localhost:5173`. Le backend autorise par défaut les deux origines localhost ci-dessus. Si Vite utilise un autre port, ajoutez son origine à `FRONTEND_URL` dans `backend/.env`, puis redémarrez le backend.

## 4. Créer les comptes et se connecter

À l’ouverture, l’application affiche la page d’inscription des étudiants. La configuration de départ ajoute les filières Informatique de gestion, Gestion des entreprises, Comptabilité et finance, Marketing et communication, Ressources humaines, Logistique et transport, et Sciences économiques. L’administrateur peut gérer ce catalogue depuis la page **Filières**. Les étudiants peuvent ensuite créer leur compte depuis la page d’accueil en choisissant une filière; ils se connecteront à `/login` pour consulter leurs résultats. Créez les comptes enseignants depuis les pages de gestion. Les comptes sont liés à leur fiche dans PostgreSQL. Pour des fiches déjà présentes dans une ancienne base, modifiez chaque fiche et définissez un mot de passe afin de créer son compte de connexion.

Le choix du rôle sur l’écran de connexion doit correspondre au compte : administrateur, enseignant ou étudiant. L’administrateur gère l’ensemble des données. Un enseignant gère les notes et moyennes de ses matières affectées. Un étudiant consulte uniquement ses propres notes, ses moyennes et son statut d’admission (moyenne générale au moins égale à 10/20).

## Contrat SOAP et stockage

- Backend SOAP : `POST http://localhost:3000/soap` ; WSDL : `GET http://localhost:3000/soap?wsdl`.
- Frontend : l’adresse SOAP se configure avec `VITE_SOAP_URL`.
- PostgreSQL : le schéma et les migrations se trouvent dans `backend/src/db/schema.sql`.
- Aucun stockage navigateur n’est utilisé pour les données métier ou la session. Les éventuelles anciennes données présentes dans le `localStorage` du navigateur ne sont pas importées automatiquement.
- Pour reconstruire le WSDL après modification de sa définition : depuis `backend/`, lancez `npm run wsdl:generate`.
