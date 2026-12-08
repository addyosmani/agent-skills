import pg from 'pg';

export const pool = new pg.Pool();

export const db = {
  one: async (sql, params) => (await pool.query(sql, params)).rows[0],
  maybeOne: async (sql, params) => (await pool.query(sql, params)).rows[0] ?? null,
  many: async (sql, params) => (await pool.query(sql, params)).rows,
  insertMany: async (table, rows) => {
    const cols = Object.keys(rows[0]);
    const values = rows.flatMap((r) => cols.map((c) => r[c]));
    const tuples = rows.map((_, i) => `(${cols.map((_, j) => `$${i * cols.length + j + 1}`).join(', ')})`);
    await pool.query(`insert into ${table} (${cols.join(', ')}) values ${tuples.join(', ')}`, values);
  },
  verifyToken: async (header) => {
    const token = (header ?? '').replace(/^Bearer /, '');
    const { rows } = await pool.query('select auth.verify_jwt($1) as user', [token]);
    if (!rows[0]?.user) throw Object.assign(new Error('unauthorised'), { status: 401 });
    return rows[0].user;
  },
};

export async function withTransaction(fn) {
  for (let attempt = 1; ; attempt++) {
    const client = await pool.connect();
    try {
      await client.query('begin isolation level serializable');
      const result = await fn(client);
      await client.query('commit');
      return result;
    } catch (err) {
      await client.query('rollback');
      if (err.code === '40001' && attempt < 3) continue;
      throw err;
    } finally {
      client.release();
    }
  }
}
