'use strict';
/**
 * supabaseClient.js — stub
 *
 * Supabase is no longer used for database operations.
 * This file is kept as a no-op stub so any import that still references it
 * does not crash the server.
 *
 * ⚠️  Do NOT use this for any new database operations.
 *      All DB operations now go through src/db.js (mssql).
 */

module.exports = {
  storage: {
    from: () => ({
      upload:      () => Promise.resolve({ data: null, error: new Error('Supabase storage not configured — use local storageService') }),
      getPublicUrl: () => ({ data: { publicUrl: '' }, error: null }),
    }),
  },
  from: () => ({
    select: () => Promise.resolve({ data: [], error: null }),
    insert: () => Promise.resolve({ data: [], error: null }),
    update: () => Promise.resolve({ data: [], error: null }),
    delete: () => Promise.resolve({ data: [], error: null }),
  }),
};
