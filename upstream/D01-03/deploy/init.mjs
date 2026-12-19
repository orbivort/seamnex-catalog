// D01-03 Atomic CRM first-boot initializer.
//
// This is the single long-running init sidecar. On every start it:
//   1. reuses (or, on first boot, generates) this instance's signing and API keys;
//   2. writes the Supabase sidecars' environment scripts and Kong's declarative config;
//   3. publishes the public runtime config and the Edge Functions tree;
//   4. waits for PostgreSQL and GoTrue, applies Atomic CRM's bundled migrations
//      one transaction at a time, and creates the first administrator.
// Once ready it stays alive: the platform renderer gives every service a
// restart policy, so a one-shot container is not an option.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const SECRETS_DIR = "/run/seamnex";
const RUNTIME_DIR = "/run/seamnex-web";
const FUNCTIONS_DIR = "/home/deno/functions";
const APP_DIR = "/app";
const READY_FILE = path.join(RUNTIME_DIR, ".ready");

const SECRET_FILES = [
  "jwt_secret",
  "jwt_keys",
  "jwt_jwks",
  "anon_key",
  "service_key",
  "publishable_key",
  "secret_key",
  "s3_access_key_id",
  "s3_secret_access_key",
];

const log = (message) => console.log(`[atomic-crm-init] ${message}`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function requiredEnv(name) {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`${name} is required`);
  }
  return value;
}

const PUBLIC_URL = requiredEnv("ATOMIC_CRM_PUBLIC_URL").replace(/\/+$/, "");
const DB_PASSWORD = requiredEnv("ATOMIC_CRM_DB_PASSWORD");
const ADMIN_EMAIL = requiredEnv("ATOMIC_CRM_ADMIN_EMAIL");
const ADMIN_PASSWORD = requiredEnv("ATOMIC_CRM_ADMIN_PASSWORD");
const ADMIN_FIRST_NAME = requiredEnv("ATOMIC_CRM_ADMIN_FIRST_NAME");
const ADMIN_LAST_NAME = requiredEnv("ATOMIC_CRM_ADMIN_LAST_NAME");

function writeAtomic(file, content, mode = 0o644) {
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, content, { mode });
  fs.renameSync(tmp, file);
}

// ---------------------------------------------------------------------------
// Keys and tokens
// ---------------------------------------------------------------------------

function opaqueKey(prefix) {
  // Same shape and checksum as supabase/supabase utils/add-new-auth-keys.sh.
  const random = crypto.randomBytes(17).toString("base64url").slice(0, 22);
  const intermediate = prefix + random;
  const checksum = crypto
    .createHash("sha256")
    .update(`supabase-self-hosted|${intermediate}`)
    .digest("base64url")
    .slice(0, 8);
  return `${intermediate}_${checksum}`;
}

function generateSecrets() {
  const jwtSecret = crypto.randomBytes(32).toString("hex");
  const { privateKey } = crypto.generateKeyPairSync("ec", {
    namedCurve: "P-256",
  });
  const jwkPrivate = privateKey.export({ format: "jwk" });
  const kid = crypto.randomUUID();
  const octKey = {
    kty: "oct",
    k: Buffer.from(jwtSecret).toString("base64url"),
    alg: "HS256",
  };

  const signingKeys = [
    {
      kty: "EC",
      kid,
      use: "sig",
      key_ops: ["sign", "verify"],
      alg: "ES256",
      ext: true,
      crv: jwkPrivate.crv,
      x: jwkPrivate.x,
      y: jwkPrivate.y,
      d: jwkPrivate.d,
    },
    octKey,
  ];
  const publicJwks = {
    keys: [
      {
        kty: "EC",
        kid,
        use: "sig",
        key_ops: ["verify"],
        alg: "ES256",
        ext: true,
        crv: jwkPrivate.crv,
        x: jwkPrivate.x,
        y: jwkPrivate.y,
      },
      octKey,
    ],
  };

  const signEs256 = (payload) => {
    const header = { alg: "ES256", typ: "JWT", kid };
    const b64Header = Buffer.from(JSON.stringify(header)).toString("base64url");
    const b64Payload = Buffer.from(JSON.stringify(payload)).toString(
      "base64url",
    );
    const data = `${b64Header}.${b64Payload}`;
    const signature = crypto
      .sign("SHA256", Buffer.from(data), {
        key: privateKey,
        dsaEncoding: "ieee-p1363",
      })
      .toString("base64url");
    return `${data}.${signature}`;
  };

  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 5 * 365 * 24 * 3600;

  return {
    jwt_secret: jwtSecret,
    jwt_keys: JSON.stringify(signingKeys),
    jwt_jwks: JSON.stringify(publicJwks),
    anon_key: signEs256({ role: "anon", iss: "supabase", iat, exp }),
    service_key: signEs256({
      role: "service_role",
      iss: "supabase",
      iat,
      exp,
    }),
    publishable_key: opaqueKey("sb_publishable_"),
    secret_key: opaqueKey("sb_secret_"),
    s3_access_key_id: crypto.randomBytes(16).toString("hex"),
    s3_secret_access_key: crypto.randomBytes(32).toString("hex"),
  };
}

function loadOrGenerateSecrets() {
  fs.mkdirSync(SECRETS_DIR, { recursive: true });
  const allPresent = SECRET_FILES.every((name) =>
    fs.existsSync(path.join(SECRETS_DIR, name)),
  );

  if (allPresent) {
    const secrets = Object.fromEntries(
      SECRET_FILES.map((name) => [
        name,
        fs.readFileSync(path.join(SECRETS_DIR, name), "utf8").trim(),
      ]),
    );
    // Validate before reusing; never silently mix a new key with an old token.
    JSON.parse(secrets.jwt_keys);
    JSON.parse(secrets.jwt_jwks);
    log("reusing the instance keys from the secret volume");
    return secrets;
  }

  if (SECRET_FILES.some((name) => fs.existsSync(path.join(SECRETS_DIR, name)))) {
    log("incomplete key set on the secret volume; generating a fresh consistent set");
  } else {
    log("first boot: generating signing keys and API keys");
  }
  const secrets = generateSecrets();
  for (const [name, value] of Object.entries(secrets)) {
    writeAtomic(path.join(SECRETS_DIR, name), `${value}\n`);
  }
  return secrets;
}

// ---------------------------------------------------------------------------
// Generated sidecar environments and Kong config
// ---------------------------------------------------------------------------

const shellQuote = (value) => `'${String(value).replace(/'/g, `'\\''`)}'`;
const exportLine = (name, value) => `export ${name}=${shellQuote(value)}\n`;

function writeSidecarEnv(secrets) {
  // GoTrue: sign with the EC key (new sessions) and verify both EC and HS256.
  writeAtomic(
    path.join(SECRETS_DIR, "env-auth.sh"),
    exportLine("JWT_SECRET", secrets.jwt_secret) +
      exportLine("GOTRUE_JWT_SECRET", secrets.jwt_secret) +
      exportLine("GOTRUE_JWT_KEYS", secrets.jwt_keys),
  );

  // PostgREST: the official image is a static binary without a shell, so it
  // cannot source an env file. It takes its complete configuration as a file
  // argument instead; the file carries the public JWKS (EC + legacy oct key).
  // PostgREST's config parser takes double-quoted strings, with JSON escaped
  // inside them: jwt-secret = "{\"keys\":[...]}".
  const configString = (value) => JSON.stringify(String(value));
  const postgrestConfig = [
    `db-uri = ${configString(`postgres://authenticator:${DB_PASSWORD}@db:5432/postgres`)}`,
    `db-schemas = ${configString("public,graphql_public")}`,
    `db-max-rows = 1000`,
    `db-extra-search-path = ${configString("public")}`,
    `db-anon-role = ${configString("anon")}`,
    `admin-server-port = 3001`,
    // Bind IPv4 loopback: the official `postgrest --ready` healthcheck
    // connects to 127.0.0.1, while resolving "localhost" here bound only ::1.
    `admin-server-host = ${configString("127.0.0.1")}`,
    `app.settings.jwt_exp = ${configString("3600")}`,
    `jwt-secret = ${configString(secrets.jwt_jwks)}`,
    "",
  ].join("\n");
  // Read by the official image's uid 1000 (postgrest) from the read-only mount.
  writeAtomic(path.join(SECRETS_DIR, "postgrest.conf"), postgrestConfig, 0o644);

  // Storage: the asymmetric keys verify user JWTs and the legacy secret is
  // still understood by the storage API's compatibility path.
  writeAtomic(
    path.join(SECRETS_DIR, "env-storage.sh"),
    exportLine(
      "DATABASE_URL",
      `postgres://supabase_storage_admin:${DB_PASSWORD}@db:5432/postgres`,
    ) +
      exportLine("ANON_KEY", secrets.anon_key) +
      exportLine("SERVICE_KEY", secrets.service_key) +
      exportLine("AUTH_JWT_SECRET", secrets.jwt_secret) +
      exportLine("JWT_JWKS", secrets.jwt_jwks) +
      exportLine("S3_PROTOCOL_ACCESS_KEY_ID", secrets.s3_access_key_id) +
      exportLine("S3_PROTOCOL_ACCESS_KEY_SECRET", secrets.s3_secret_access_key),
  );

  // Edge Functions. SB_PUBLISHABLE_KEY is an Atomic CRM 2.0 requirement used
  // by UserMiddleware; SB_JWT_ISSUER must equal GoTrue's issuer (set in the
  // service environment to the public /auth/v1 URL).
  writeAtomic(
    path.join(SECRETS_DIR, "env-functions.sh"),
    exportLine("JWT_SECRET", secrets.jwt_secret) +
      exportLine("SUPABASE_JWKS", secrets.jwt_jwks) +
      exportLine("SUPABASE_ANON_KEY", secrets.anon_key) +
      exportLine("SUPABASE_SERVICE_ROLE_KEY", secrets.service_key) +
      exportLine(
        "SUPABASE_PUBLISHABLE_KEYS",
        JSON.stringify({ default: secrets.publishable_key }),
      ) +
      exportLine(
        "SUPABASE_SECRET_KEYS",
        JSON.stringify({ default: secrets.secret_key }),
      ) +
      exportLine("SB_PUBLISHABLE_KEY", secrets.publishable_key),
  );

  // Kong translates opaque sb_ keys into internal ES256 JWTs for GoTrue,
  // PostgREST, Storage and Edge Functions. The logic mirrors
  // supabase/supabase volumes/api/kong-entrypoint.sh (opaque mode), but the
  // final YAML is rendered here in JavaScript instead of with awk.
  const luaAuth =
    `$((headers.authorization ~= nil and headers.authorization:sub(1, 10) ~= 'Bearer sb_' and headers.authorization) ` +
    `or (headers.apikey == '${secrets.secret_key}' and 'Bearer ${secrets.service_key}') ` +
    `or (headers.apikey == '${secrets.publishable_key}' and 'Bearer ${secrets.anon_key}') ` +
    `or headers.apikey)`;
  const luaFunctions =
    `$((headers.apikey == '${secrets.secret_key}' and '${secrets.service_key}') ` +
    `or (headers.apikey == '${secrets.publishable_key}' and '${secrets.anon_key}') ` +
    `or (headers.authorization == 'Bearer ${secrets.secret_key}' and '${secrets.service_key}') ` +
    `or (headers.authorization == 'Bearer ${secrets.publishable_key}' and '${secrets.anon_key}') ` +
    `or nil)`;

  const kongVars = {
    SUPABASE_ANON_KEY: secrets.anon_key,
    SUPABASE_SERVICE_KEY: secrets.service_key,
    SUPABASE_PUBLISHABLE_KEY: secrets.publishable_key,
    SUPABASE_SECRET_KEY: secrets.secret_key,
    ANON_KEY_ASYMMETRIC: secrets.anon_key,
    SERVICE_ROLE_KEY_ASYMMETRIC: secrets.service_key,
    // kong.yml places these in YAML double-quoted scalars; the expressions
    // contain only single-quoted Lua strings, so no YAML escaping is needed.
    LUA_AUTH_EXPR: luaAuth,
    LUA_FUNCTIONS_EXPR: luaFunctions,
  };

  const template = fs.readFileSync(
    path.join(APP_DIR, "supabase", "kong.yml"),
    "utf8",
  );
  const rendered = template.replace(
    /\$([A-Za-z_][A-Za-z_0-9]*)/g,
    (match, name) => {
      if (!(name in kongVars)) {
        throw new Error(`kong.yml template references unknown variable ${name}`);
      }
      return kongVars[name];
    },
  );
  if (/\$[A-Za-z_]/.test(rendered)) {
    throw new Error("kong.yml still contains an unresolved variable");
  }
  writeAtomic(path.join(SECRETS_DIR, "kong.yml"), rendered, 0o644);

  // Kong runs as the unprivileged kong user. It sources this file and copies
  // the declarative config to a writable location before its entrypoint runs.
  writeAtomic(
    path.join(SECRETS_DIR, "env-kong.sh"),
    "cp /run/seamnex/kong.yml /tmp/kong.yml\n" +
      exportLine("KONG_DECLARATIVE_CONFIG", "/tmp/kong.yml") +
      Object.entries(kongVars)
        .map(([name, value]) => exportLine(name, value))
        .join(""),
  );
}

function publishRuntimeConfig(secrets) {
  fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  const config = {
    supabaseUrl: PUBLIC_URL,
    supabasePublishableKey: secrets.publishable_key,
  };
  writeAtomic(
    path.join(RUNTIME_DIR, "config.js"),
    `window._atomicCrmConfig = ${JSON.stringify(config, null, 2)};\n`,
  );
}

function syncDirectory(srcDir, label) {
  if (!fs.existsSync(srcDir)) {
    throw new Error(`${label} source directory ${srcDir} is missing from the image`);
  }
  let expected = new Set();
  for (const entry of fs.readdirSync(srcDir)) {
    if (entry === ".env") continue;
    expected.add(entry);
    const source = path.join(srcDir, entry);
    const target = path.join(FUNCTIONS_DIR, entry);
    fs.rmSync(target, { recursive: true, force: true });
    fs.cpSync(source, target, { recursive: true, dereference: true });
  }
  return expected;
}

function publishFunctions() {
  fs.mkdirSync(FUNCTIONS_DIR, { recursive: true });
  const expected = syncDirectory(path.join(APP_DIR, "functions"), "Atomic CRM functions");
  // The edge-runtime loads its router from <functions>/main. The image keeps
  // that router in /app/functions-main, separate from the Atomic functions.
  const mainSource = path.join(APP_DIR, "functions-main");
  if (!fs.existsSync(mainSource)) {
    throw new Error(`Supabase functions router source directory ${mainSource} is missing from the image`);
  }
  fs.rmSync(path.join(FUNCTIONS_DIR, "main"), { recursive: true, force: true });
  fs.cpSync(mainSource, path.join(FUNCTIONS_DIR, "main"), { recursive: true, dereference: true });
  expected.add("main");
  for (const entry of fs.readdirSync(FUNCTIONS_DIR)) {
    if (!expected.has(entry)) {
      fs.rmSync(path.join(FUNCTIONS_DIR, entry), { recursive: true, force: true });
    }
  }
  for (const required of ["main", "users", "_shared"]) {
    if (!expected.has(required)) {
      throw new Error(`functions tree is missing ${required}`);
    }
  }
  log("published the pinned Edge Functions and Supabase router to the shared volume");
}

// ---------------------------------------------------------------------------
// PostgreSQL: wait, migrate, seed
// ---------------------------------------------------------------------------

const psqlEnv = { ...process.env, PGPASSWORD: DB_PASSWORD };
const psqlBaseArgs = [
  "-h",
  "db",
  "-p",
  "5432",
  "-U",
  "postgres",
  "-d",
  "postgres",
  "-X",
  "-q",
  "-v",
  "ON_ERROR_STOP=1",
];

function psql(args, input) {
  const result = spawnSync("psql", [...psqlBaseArgs, ...args], {
    cwd: APP_DIR,
    env: psqlEnv,
    input,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `psql exited ${result.status}: ${(result.stderr || result.stdout || "").trim()}`,
    );
  }
  return result.stdout ?? "";
}

async function waitFor(name, probe, timeoutMs = 300_000, intervalMs = 2000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  for (;;) {
    try {
      if (await probe()) {
        log(`${name} is ready`);
        return;
      }
    } catch (error) {
      lastError = error;
    }
    if (Date.now() > deadline) {
      throw new Error(
        `${name} did not become ready within ${Math.round(timeoutMs / 1000)}s` +
          (lastError ? `: ${lastError.message}` : ""),
      );
    }
    await sleep(intervalMs);
  }
}

async function waitForDatabase() {
  await waitFor("PostgreSQL", () => {
    const result = spawnSync(
      "pg_isready",
      ["-h", "db", "-p", "5432", "-U", "postgres", "-d", "postgres", "-q"],
      { env: psqlEnv, encoding: "utf8" },
    );
    return result.status === 0;
  });
}

async function waitForAuth() {
  await waitFor("GoTrue", async () => {
    const response = await fetch("http://auth:9999/health", {
      signal: AbortSignal.timeout(4000),
    });
    await response.arrayBuffer();
    return response.ok;
  });
}

function applyMigrations() {
  psql(
    ["-tA"],
    `CREATE SCHEMA IF NOT EXISTS supabase_migrations;
CREATE TABLE IF NOT EXISTS supabase_migrations.schema_migrations (
  version text PRIMARY KEY,
  statements text[],
  name text
);
`,
  );

  const applied = new Set(
    psql(["-tA", "-c", "SELECT version FROM supabase_migrations.schema_migrations"])
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  );

  const migrationsDir = path.join(APP_DIR, "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  if (files.length === 0) throw new Error("no bundled migrations found");

  let newlyApplied = 0;
  for (const file of files) {
    const stem = file.slice(0, -".sql".length);
    const underscore = stem.indexOf("_");
    if (underscore <= 0) throw new Error(`unexpected migration filename: ${file}`);
    const version = stem.slice(0, underscore);
    const name = stem.slice(underscore + 1);
    if (!/^[0-9]+$/.test(version)) {
      throw new Error(`migration version is not numeric: ${file}`);
    }
    if (applied.has(version)) continue;

    const sqlPath = path.join(migrationsDir, file);
    log(`applying migration ${file}`);
    psql(
      ["-tA"],
      `BEGIN;
\\i ${psqlPathLiteral(sqlPath)}
INSERT INTO supabase_migrations.schema_migrations (version, name)
VALUES (${sqlLiteral(version)}, ${sqlLiteral(name)});
COMMIT;
`,
    );
    applied.add(version);
    newlyApplied += 1;
  }
  log(
    newlyApplied === 0
      ? `all ${files.length} migrations were already recorded`
      : `applied ${newlyApplied} of ${files.length} migrations`,
  );
}

const sqlLiteral = (value) => `'${String(value).replace(/'/g, "''")}'`;
const psqlPathLiteral = (value) => `'${String(value).replace(/'/g, "''")}'`;

function readSecret(name) {
  return fs.readFileSync(path.join(SECRETS_DIR, name), "utf8").trim();
}

async function ensureFirstAdministrator() {
  const salesCount = Number(
    psql(["-tA", "-c", "SELECT count(*) FROM public.sales"]).trim(),
  );
  if (Number.isFinite(salesCount) && salesCount > 0) {
    log("administrator already provisioned; leaving existing users unchanged");
    return;
  }

  const serviceKey = readSecret("service_key");
  log(`creating the first administrator ${ADMIN_EMAIL}`);
  const response = await fetch("http://auth:9999/admin/users", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: {
        first_name: ADMIN_FIRST_NAME,
        last_name: ADMIN_LAST_NAME,
      },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(
      `creating the first administrator failed with HTTP ${response.status}: ${text.slice(0, 500)}`,
    );
  }

  const after = Number(
    psql(["-tA", "-c", "SELECT count(*) FROM public.sales WHERE administrator = true"])
      .trim(),
  );
  if (!(after > 0)) {
    throw new Error("the first administrator was created but no administrator sales row exists");
  }
  await sleep(1000);
  log("first administrator created and promoted by the Atomic CRM trigger");
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  fs.rmSync(READY_FILE, { force: true });

  const secrets = loadOrGenerateSecrets();
  writeSidecarEnv(secrets);
  publishRuntimeConfig(secrets);
  publishFunctions();

  await waitForDatabase();
  await waitForAuth();
  applyMigrations();
  await ensureFirstAdministrator();

  writeAtomic(READY_FILE, `${new Date().toISOString()}\n`);
  log(`ready at ${PUBLIC_URL}`);
  // Keep this sidecar alive; the platform applies restart: unless-stopped.
  setInterval(() => {}, 1 << 30);
}

main().catch((error) => {
  console.error(`[atomic-crm-init] FAILED: ${error.stack || error.message}`);
  process.exit(1);
});
