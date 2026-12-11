import pg from "pg";

const tenantTables = [
  "organizations",
  "organization_memberships",
  "organization_audit_events",
  "assets",
  "security_incidents",
  "incident_evidence",
] as const;

const databaseUrl = process.env["DATABASE_URL"];
if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set before applying tenant RLS.");
}

const pool = new pg.Pool({ connectionString: databaseUrl });

try {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<{
      relname: string;
      relrowsecurity: boolean;
    }>(
      `
        SELECT relname, relrowsecurity
        FROM pg_class
        WHERE relnamespace = 'public'::regnamespace
          AND relname = ANY($1::text[])
      `,
      [[...tenantTables]],
    );

    if (
      result.rows.length !== tenantTables.length ||
      result.rows.some((row) => !row.relrowsecurity)
    ) {
      throw new Error(
        "Tenant tables are missing or row-level security is not enabled.",
      );
    }

    for (const table of tenantTables) {
      await client.query(
        `ALTER TABLE "public"."${table}" FORCE ROW LEVEL SECURITY`,
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
