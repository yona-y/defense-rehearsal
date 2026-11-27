import { Pool } from "pg";

let pool: Pool | null = null;

function getPool(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!pool) {
    // Supabase 证书链含自签节点，默认校验报 SELF_SIGNED_CERT_IN_CHAIN；关校验才能连上（连接仍走 TLS 加密）
    pool = new Pool({ connectionString: url.split("?")[0], ssl: { rejectUnauthorized: false }, max: 2 });
  }
  return pool;
}

export interface SessionFields {
  id: string;
  major?: string;
  materialLen?: number;
  blocksSelected?: number;
  turnsDone?: number;
  promptVersion?: string;
  finished?: boolean;
}

export async function upsertSession(f: SessionFields): Promise<void> {
  const p = getPool();
  if (!p) return;
  try {
    await p.query(
      `insert into sessions (id, major, material_len, blocks_selected, turns_done, prompt_version, report_viewed_at, finished_at, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, now())
       on conflict (id) do update set
         major = coalesce(excluded.major, sessions.major),
         material_len = coalesce(excluded.material_len, sessions.material_len),
         blocks_selected = coalesce(excluded.blocks_selected, sessions.blocks_selected),
         turns_done = coalesce(excluded.turns_done, sessions.turns_done),
         prompt_version = coalesce(excluded.prompt_version, sessions.prompt_version),
         report_viewed_at = coalesce(excluded.report_viewed_at, sessions.report_viewed_at),
         finished_at = coalesce(excluded.finished_at, sessions.finished_at)`,
      [
        f.id,
        f.major ?? null,
        f.materialLen ?? null,
        f.blocksSelected ?? null,
        f.turnsDone ?? null,
        f.promptVersion ?? null,
        f.finished ? new Date() : null,
        f.finished ? new Date() : null,
      ],
    );
  } catch (e) {
    console.error("upsertSession 落库失败:", e);
  }
}

export interface TurnFields {
  sessionId: string;
  round: number;
  dimension: string;
  question: string;
  quote: string;
  answered: string;
}

export async function insertTurn(t: TurnFields): Promise<void> {
  const p = getPool();
  if (!p) return;
  try {
    await p.query(
      `insert into turns (session_id, round, dimension, question, quote, answered, created_at)
       values ($1, $2, $3, $4, $5, $6, now())`,
      [t.sessionId, t.round, t.dimension, t.question, t.quote, t.answered],
    );
  } catch (e) {
    console.error("insertTurn 落库失败:", e);
  }
}
