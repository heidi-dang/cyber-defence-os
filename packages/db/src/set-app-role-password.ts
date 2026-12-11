import pg from "pg";

const databaseUrl = process.env["DATABASE_URL"];
const password = process.env["CYBER_DEFENCE_APP_DB_PASSWORD"];

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for one-time app-role setup.");
}

if (!password || password.length < 32) {
  throw new Error(
    "CYBER_DEFENCE_APP_DB_PASSWORD must be set to a unique password of at least 32 characters.",
  );
}

const pool = new pg.Pool({ connectionString: databaseUrl, max: 1 });

try {
  const role = await pool.query<{
    rolcanlogin: boolean;
    rolsuper: boolean;
    rolbypassrls: boolean;
  }>(
    `
      SELECT rolcanlogin, rolsuper, rolbypassrls
      FROM pg_roles
      WHERE rolname = $1
    `,
    ["cyber_defence_app"],
  );

  const appRole = role.rows[0];
  if (
    !appRole ||
    !appRole.rolcanlogin ||
    appRole.rolsuper ||
    appRole.rolbypassrls
  ) {
    throw new Error("The restricted application role is not ready.");
  }

  const statement = await pool.query<{ command: string }>(
    "SELECT format('ALTER ROLE cyber_defence_app PASSWORD %L', $1::text) AS command",
    [password],
  );
  await pool.query(statement.rows[0]!.command);
  console.log("The restricted app-role password is configured. The secret was not printed.");
} catch (error) {
  const errorCode =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "unknown";
  console.error(
    `App-role password setup failed (error code: ${errorCode}). The secret was not printed.`,
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
