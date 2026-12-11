#!/usr/bin/env bash
set -euo pipefail

if [[ -n "${DATABASE_URL:-}" && -n "${CYBER_DEFENCE_APP_DB_PASSWORD:-}" ]]; then
  restricted_database_url="$(
    node -e '
      const url = new URL(process.env.DATABASE_URL);
      url.username = "cyber_defence_app";
      url.password = process.env.CYBER_DEFENCE_APP_DB_PASSWORD;
      process.stdout.write(url.toString());
    '
  )"
  export DATABASE_URL="$restricted_database_url"
else
  unset DATABASE_URL
fi

# Do not pass the schema-owner credentials or the app password into the API process.
unset PGUSER PGPASSWORD CYBER_DEFENCE_APP_DB_PASSWORD
unset restricted_database_url

exec "$@"
