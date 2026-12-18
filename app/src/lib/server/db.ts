import postgres from 'postgres';

// Connection settings come from the standard PG* environment variables
// (PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD). Load them from an env
// file outside the repo (template: ../.env.example); never commit them.
// The app only reads, so every session is forced read-only.
export const sql = postgres({
	max: 5,
	idle_timeout: 30,
	connect_timeout: 5,
	connection: { default_transaction_read_only: true, application_name: 'conjugueur-app' }
});
