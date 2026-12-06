# Backend code guide

This guide describes the backend as it is implemented in this repository. The service is a Node.js application that exposes school-management operations over SOAP 1.2, validates business rules, and stores the data in PostgreSQL.

## 1. How a request moves through the backend

    React frontend
        | SOAP 1.2 XML over HTTP
        v
    Express + node-soap (src/app.js)
        v
    SOAP operation adapter (src/soap/service.js)
        v
    Business service (src/services/)
        v
    Repository (src/db/)
        v
    PostgreSQL

Each layer has one main job:

- The WSDL describes operation names, request fields, response fields, and XML types.
- The SOAP adapter connects each WSDL operation to the matching business service and checks roles.
- Services validate the request and enforce school rules.
- Repositories run parameterized SQL and map database rows to JavaScript objects.
- PostgreSQL constraints protect relationships and values even if another client calls the service.

## 2. Important files

| File or folder | Purpose |
| --- | --- |
| src/server.js | Starts the HTTP server and closes the server and database pool during shutdown. |
| src/app.js | Configures Express and CORS, exposes the JSON health check, and attaches the SOAP server at /soap. |
| src/soap/service.js | Maps SOAP operations to services, enforces authentication and roles, and converts errors to SOAP Faults. |
| src/soap/gestionEtudiants.wsdl | The SOAP contract served to clients at /soap?wsdl. |
| src/scripts/generate-wsdl.js | Source definition for the generated WSDL. Regenerate the WSDL after changing its operations or data types. |
| src/services/ | Business rules for authentication, students, teachers, programmes, subjects, notes, and averages. |
| src/db/ | PostgreSQL repositories and the SQL schema/migrations. |
| src/config/db.js | Creates the PostgreSQL connection pool from environment settings. |
| src/config/constants.js | Defines note types, contract types, starter filières, admission threshold, and mention thresholds. |
| src/utils/validation.js | Shared checks for objects, text, email addresses, identifiers, and numeric ranges. |
| src/utils/soapFault.js | Maps application and PostgreSQL errors to SOAP Fault responses. |
| src/utils/password.js | Hashes and verifies passwords with Node.js scrypt. |
| src/utils/calculs.js | Pure functions for subject averages, weighted averages, mentions, admission status, and rounding. |
| src/scripts/init-db.js | Runs the schema migration, inserts missing starter filières, and creates the initial administrator when one does not exist. |
| tests/calculs.test.js | Unit tests for the calculation helpers. |

## 3. SOAP operations and access rules

All business operations use POST /soap. The WSDL is available at GET /soap?wsdl. The only JSON operation is GET /health.

| Operation group | Examples | Access |
| --- | --- | --- |
| Account access | SeConnecter, SeDeconnecter | Public login; logout requires a valid session. |
| Student registration | InscrireEtudiant | Public. It creates a student profile and its student login account together. |
| Filières | ListerFilieres | Public list used by sign-up and management forms. |
| Filières | AjouterFiliere, SupprimerFiliere | Administrator only. |
| Students and teachers | Lister, Rechercher, Ajouter, Modifier, Supprimer operations | Administrator; teachers can list students needed for grade entry. |
| Subjects | ListerMatieres | Administrator sees all subjects; a teacher sees only subjects assigned to them. |
| Subjects | AjouterMatiere, ModifierMatiere, SupprimerMatiere | Administrator only. |
| Notes | ListerNotesEtudiant, ObtenirMoyenneEtudiant | Administrator or the student who owns the requested student ID. |
| Notes | AjouterNote, ModifierNote, SupprimerNote | Administrator or the teacher assigned to that subject. |
| Teacher notes | ListerNotesEnseignant | Teacher only; results are limited to the teacher's assigned subjects. |
| Class averages | ListerMoyennesGenerales | Administrator only. |

Protected operations receive a sessionToken. The adapter resolves the token to a user, checks the user's role, removes the token from the business data, and then calls the service. Student ownership and teacher-to-subject assignment are checked again for the relevant note and result operations. Hiding a page in the frontend is not the authorization boundary; these backend checks are.

The student sign-up operation is deliberately limited to the student fields in the WSDL. It cannot choose an administrator or teacher role. The account password must contain at least 12 characters.

## 4. Data model

The SQL schema is in src/db/schema.sql.

| Table | Stored information and relationships |
| --- | --- |
| app_users | Login email, display name, password hash, role, and optional link to a teacher or student profile. |
| app_sessions | Session token hash, owning user, creation time, and expiry time. |
| filieres | Programme names. The name is the key used by student records. |
| etudiants | Student name, email, class, and filière. Email is unique; the filière references filieres. |
| enseignants | Teacher name, email, and contract type. Email is unique. |
| matieres | Subject name, positive coefficient, and its responsible teacher. |
| notes | Student, subject, score from 0 to 20, and one of DS, TP, or EXAMEN. |

The schema file is repeatable: db:setup applies it on first setup and on later runs. Its filière migration inserts any existing student filière names into the filieres table before adding the foreign key. This preserves programme values already stored in older databases. The setup script then inserts the starter names from FILIERES_INITIALES with ON CONFLICT DO NOTHING, so re-running setup does not duplicate records. The starter list is Informatique de gestion, Gestion des entreprises, Comptabilité et finance, Marketing et communication, Ressources humaines, Logistique et transport, and Sciences économiques.

Student and teacher profiles can be linked to app_users. Deleting a profile also removes its linked login account and sessions. Student deletion cascades to that student's notes. A subject cannot be deleted while a note references it, and a filière cannot be deleted while a student uses it.

## 5. Business services

### Authentication

AuthService validates login credentials and role, verifies the password hash, creates a random session token, and returns a public user object. The raw token is returned to the frontend; AuthRepository stores only its SHA-256 hash. Sessions expire after seven days. Password hashes use scrypt.

AuthRepository stores initial administrator accounts, links student and teacher profiles to login accounts, and creates, finds, and deletes sessions. The initial admin is created by db:setup from ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD. Running setup again does not replace an existing administrator password.

### Students and teachers

EtudiantService validates student fields, verifies that the selected filière exists, writes the profile, then creates or updates the linked login account. If account creation fails during a new student registration, the new student profile is removed.

EnseignantService validates teacher fields and contract type, then synchronizes the teacher profile with its login account. Account passwords must contain at least 12 characters when set.

### Filières and subjects

FiliereService validates programme names, prevents duplicate names, and prevents deletion while students still use a programme. FiliereRepository contains the SQL for listing and modifying those programme names.

MatiereService checks the subject name and positive coefficient and confirms that the responsible teacher exists. MatiereRepository performs the subject writes and joins teacher details for display.

### Notes and averages

NoteService accepts only DS, TP, or EXAMEN scores from 0 to 20, with at most two decimal places. It checks that the student and subject exist, that selected class and filière match the student, and that a teacher owns the subject before the teacher can manage its notes.

NoteRepository stores each assessment separately. It also provides the subject and student data needed by the results pages.

The calculation rules live in src/utils/calculs.js:

1. A subject average is the arithmetic mean of all the student's notes for that subject. Each note has equal weight.
2. The overall average is a weighted mean of subject averages, using each subject's coefficient.
3. Only subjects with at least one note contribute to the overall average.
4. Returned averages are rounded to two decimal places.
5. Admission starts at 10/20. Mention thresholds are passable at 10, assez bien at 12, bien at 14, and très bien at 16.

## 6. Validation and errors

The WSDL gives SOAP clients the expected XML field types. The service layer performs the business checks: required text, valid email, positive IDs, valid score ranges, valid note types, and existing relationships.

Services throw AppError with an application code and a French message. soapFault.js maps those errors to SOAP Fault responses. Common codes are:

- VALIDATION_ERROR for missing or invalid values.
- UNAUTHENTICATED for absent, invalid, or expired sessions.
- FORBIDDEN when a role, student, or teacher is not allowed to perform an operation.
- NOT_FOUND when the requested profile or subject does not exist.
- CONFLICT for duplicate values or a deletion blocked by a database relationship.

Database queries pass user values as parameters. Avoid inserting values from a SOAP request directly into SQL text.

## 7. Database and server configuration

Use Node.js 20 or later and PostgreSQL. From the backend directory:

    Copy-Item .env.example .env
    # Set DATABASE_URL, ADMIN_EMAIL, and ADMIN_PASSWORD in .env.
    # ADMIN_PASSWORD must be at least 12 characters.
    npm install
    npm run db:setup
    npm run dev

The service listens on port 3000 by default. Relevant settings include DATABASE_URL, PORT, PUBLIC_URL, FRONTEND_URL, PG_SSL, and PG_POOL_MAX. FRONTEND_URL is a comma-separated list of permitted browser origins. Setup inserts the starter filières and preserves any programme values already in the database. Do not commit the local .env file.

The frontend SOAP URL is configured separately with VITE_SOAP_URL. The default backend endpoint is http://localhost:3000/soap.

To regenerate the WSDL after changing src/scripts/generate-wsdl.js, run this command from the backend directory:

    npm run wsdl:generate

## 8. Where to make common changes

| Change | Files to review |
| --- | --- |
| Add or change a SOAP operation | src/soap/service.js, src/scripts/generate-wsdl.js, then regenerate src/soap/gestionEtudiants.wsdl. Add/update the frontend SOAP service too. |
| Change who can call an operation | Role lists and secured handlers in src/soap/service.js. Keep ownership checks in the relevant business service. |
| Change a data rule | The owning class in src/services/, corresponding database constraints in src/db/schema.sql, and WSDL types if the request shape changes. |
| Change SQL or response field mapping | The corresponding repository in src/db/. |
| Change a grade type or admission threshold | src/config/constants.js, src/utils/calculs.js, and the WSDL note types where appropriate. |
| Add a table or relationship | src/db/schema.sql and the corresponding repository/service. Ensure the migration preserves existing rows. |

Keep each layer focused: SOAP transport and role checks in the adapter, school rules in services, SQL in repositories, and shared pure calculations in utils.
