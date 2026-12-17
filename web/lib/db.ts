import "server-only";
import { neon } from "@neondatabase/serverless";

type Row = Record<string, unknown>;
type Stmt = [string, unknown[]];

// Production: Neon over HTTP (one round trip per call, works inside a Worker).
// Local development: a plain Postgres through `pg`, loaded at runtime only so it
// never enters the Worker bundle. Set LOCAL_PG_URL to use it.
type LocalPool = {
  query: (t: string, p: unknown[]) => Promise<{ rows: Row[] }>;
  connect: () => Promise<{ query: LocalPool["query"]; release: () => void }>;
};
let localPool: LocalPool | null = null;

async function local(): Promise<LocalPool | null> {
  const url = process.env.LOCAL_PG_URL;
  if (!url) return null;
  if (!localPool) {
    const mod = "pg";
    const { default: pg } = await import(/* webpackIgnore: true */ mod);
    localPool = new pg.Pool({ connectionString: url, max: 4 }) as LocalPool;
  }
  return localPool;
}

function neonSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return neon(url);
}

export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  const pool = await local();
  if (pool) return (await pool.query(text, params)).rows as T[];
  return (await neonSql().query(text, params)) as T[];
}

/** Several read-only statements in one transaction (one HTTP round trip on Neon). Returns each statement's rows. */
export async function tx(stmts: Stmt[]): Promise<Row[][]> {
  return runTx(stmts, true);
}

/** Several statements in one read-write transaction (for admin actions). */
export async function writeTx(stmts: Stmt[]): Promise<Row[][]> {
  return runTx(stmts, false);
}

async function runTx(stmts: Stmt[], readOnly: boolean): Promise<Row[][]> {
  const pool = await local();
  if (pool) {
    const c = await pool.connect();
    try {
      await c.query(readOnly ? "begin read only" : "begin", []);
      const out: Row[][] = [];
      for (const [t, p] of stmts) out.push((await c.query(t, p)).rows);
      await c.query("commit", []);
      return out;
    } catch (e) {
      await c.query("rollback", []);
      throw e;
    } finally {
      c.release();
    }
  }
  const sql = neonSql();
  return (await sql.transaction(stmts.map(([t, p]) => sql.query(t, p)), { readOnly })) as Row[][];
}
