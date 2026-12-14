# Ignite database

Use a new MySQL 8 database. Do not import the Laravel database. All IDs are unsigned BIGINT except industry IDs. The application uses mysql2 prepared statements and a connection pool; no ORM is involved.

As a local MySQL administrator, run:

```sql
CREATE DATABASE ignite CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'ignite_app'@'localhost' IDENTIFIED BY 'replace-with-your-own-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, REFERENCES, INDEX ON ignite.* TO 'ignite_app'@'localhost';
```

Set `DB_PASSWORD` in `server/.env`, then run `npm run db:init` from the project root. The script imports schema.sql and seed.sql. Public-key retrieval for MySQL authentication is enabled outside production; production connections must use TLS or a trusted server public key. In production, use a separate schema-deployment account and restrict the application account to SELECT, INSERT, UPDATE, DELETE. For existing v0.2.0 databases use npm run db:migrate, which now includes the role enum upgrade. Stop the app and back up first. Never run it against the original Laravel database.
