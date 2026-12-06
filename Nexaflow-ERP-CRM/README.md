# Nexaflow ERP / CRM

University project adaptation of the open-source IDURAR ERP CRM project. Branding modified on 2026-12-06; business logic and database setting keys retained. Original project: https://github.com/idurar/idurar-erp-crm. Licensed under GNU AGPL v3; see LICENSE and UPSTREAM-README.md for attribution and original documentation.

## Run locally

Configure a valid MongoDB connection and secure JWT secret in `backend/.env`. Install dependencies separately in `backend` and `frontend` using `npm ci`. Start each with `npm run dev` in separate terminals. Follow the setup screen if needed. See INSTALLATION-INSTRUCTIONS.md for details.

Existing database names and keys should not be renamed merely for branding. Existing company logos stored in a database may need to be updated via Settings.
