import { Pool } from 'pg';
import { ShiftReport, ShiftName } from '../src/types';
import { INITIAL_SHIFT_REPORTS } from '../src/data/seedData';

// Connection string provided for Neon PostgreSQL
const NEON_DEFAULT_URL = 'postgresql://neondb_owner:npg_vDZPFVJSk07Y@ep-empty-heart-axmqd708-pooler.c-4.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL || NEON_DEFAULT_URL;

let pool: Pool | null = null;
let isPostgresConnected = false;
let dbLastError: string | null = null;

// In-memory fallback dataset in case remote Postgres is temporarily unreachable
let memoryReports: ShiftReport[] = JSON.parse(JSON.stringify(INITIAL_SHIFT_REPORTS));

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString,
      ssl: {
        rejectUnauthorized: false,
      },
      connectionTimeoutMillis: 10000,
      max: 10,
    });

    pool.on('error', (err) => {
      console.warn('[PostgreSQL Engine] Pool error occurred:', err.message);
      isPostgresConnected = false;
      dbLastError = err.message;
    });
  }
  return pool;
}

function deriveShiftName(code: string): ShiftName {
  if (code === 'Shift 2') return 'Shift 2 [Day 08:00-16:00 - Crew A]';
  if (code === 'Shift 3') return 'Shift 3 [Evening 16:00-24:00 - Crew B]';
  return 'Shift 1 [Night 00:00-08:00 - Crew E]';
}

// Convert database row to ShiftReport object
function rowToShiftReport(row: any): ShiftReport {
  const fullData = row.full_data ? (typeof row.full_data === 'string' ? JSON.parse(row.full_data) : row.full_data) : {};
  
  return {
    id: row.id,
    unit: row.unit,
    date: row.date,
    shiftCode: row.shift_code,
    shiftName: fullData.shiftName || deriveShiftName(row.shift_code),
    outgoingSupervisor: row.outgoing_supervisor,
    incomingSupervisor: row.incoming_supervisor,
    chiefEngineer: fullData.chiefEngineer || 'Engr. A. K. M. Shamsuddin (Chief Reactor Engineer)',
    reactorPowerState: fullData.reactorPowerState || '100% Nnom (Full Power Continuous Base Load)',
    primaryPressureMpa: row.primary_pressure_mpa !== null ? Number(row.primary_pressure_mpa) : (fullData.primaryPressureMpa ?? 15.7),
    primaryTempAvgC: row.primary_temp_avg_c !== null ? Number(row.primary_temp_avg_c) : (fullData.primaryTempAvgC ?? 320.4),
    boronConcGKg: row.boron_conc_g_kg !== null ? Number(row.boron_conc_g_kg) : (fullData.boronConcGKg ?? 1.25),
    pressurizerLevelM: row.pressurizer_level_m !== null ? Number(row.pressurizer_level_m) : (fullData.pressurizerLevelM ?? 8.85),
    handoverRemarks: row.handover_remarks || fullData.handoverRemarks || '',
    signOffStatus: fullData.signOffStatus || {
      outgoingSigned: true,
      outgoingSignedAt: row.created_at,
      incomingSigned: true,
      incomingSignedAt: row.created_at,
      chiefApproved: false,
    },
    rawNotes: fullData.rawNotes,
    entries: typeof row.entries === 'string' ? JSON.parse(row.entries) : (row.entries || fullData.entries || []),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

export async function initDatabase(): Promise<boolean> {
  try {
    const client = getPool();
    const testResult = await client.query('SELECT NOW() as now_time, current_database() as db_name;');
    console.log(`[PostgreSQL Engine] Connected successfully to Neon DB "${testResult.rows[0]?.db_name}" at ${testResult.rows[0]?.now_time}`);
    
    // Create shift_reports table with full_data support
    await client.query(`
      CREATE TABLE IF NOT EXISTS shift_reports (
        id TEXT PRIMARY KEY,
        unit TEXT NOT NULL,
        date TEXT NOT NULL,
        shift_code TEXT NOT NULL,
        incoming_supervisor TEXT NOT NULL,
        outgoing_supervisor TEXT NOT NULL,
        handover_remarks TEXT DEFAULT '',
        primary_pressure_mpa NUMERIC,
        primary_temp_avg_c NUMERIC,
        boron_conc_g_kg NUMERIC,
        pressurizer_level_m NUMERIC,
        entries JSONB NOT NULL DEFAULT '[]'::jsonb,
        full_data JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_shift_reports_date ON shift_reports(date);
      CREATE INDEX IF NOT EXISTS idx_shift_reports_unit ON shift_reports(unit);
      CREATE INDEX IF NOT EXISTS idx_shift_reports_shift ON shift_reports(shift_code);
    `);

    // Check if initial seeding is needed
    const countResult = await client.query('SELECT COUNT(*) as total FROM shift_reports;');
    const totalCount = parseInt(countResult.rows[0]?.total || '0', 10);

    if (totalCount === 0) {
      console.log(`[PostgreSQL Engine] Empty database detected. Seeding ${INITIAL_SHIFT_REPORTS.length} initial shift logs...`);
      for (const report of INITIAL_SHIFT_REPORTS) {
        await upsertReport(report);
      }
      console.log('[PostgreSQL Engine] Initial seed complete.');
    }

    isPostgresConnected = true;
    dbLastError = null;
    return true;
  } catch (err: any) {
    console.warn('[PostgreSQL Engine] Initialization warning (falling back to memory store):', err.message);
    isPostgresConnected = false;
    dbLastError = err.message;
    return false;
  }
}

export async function getDbTelemetry() {
  let count = memoryReports.length;
  if (isPostgresConnected) {
    try {
      const client = getPool();
      const res = await client.query('SELECT COUNT(*) as total FROM shift_reports;');
      count = parseInt(res.rows[0]?.total || '0', 10);
    } catch {
      // Fallback
    }
  }

  return {
    isPostgresConnected,
    storageType: isPostgresConnected ? 'Neon PostgreSQL (Cloud Serverless)' : 'In-Memory Fallback Store',
    reportCount: count,
    dbLastError,
    endpoint: 'ep-empty-heart-axmqd708-pooler.c-4.us-east-2.aws.neon.tech/neondb',
  };
}

export async function fetchAllReports(filters?: {
  unit?: string;
  date?: string;
  shift?: string;
  category?: string;
  surveillance?: string;
  search?: string;
}): Promise<ShiftReport[]> {
  if (isPostgresConnected) {
    try {
      const client = getPool();
      let query = 'SELECT * FROM shift_reports WHERE 1=1';
      const params: any[] = [];

      if (filters?.unit && filters.unit !== 'ALL') {
        params.push(filters.unit);
        query += ` AND unit = $${params.length}`;
      }
      if (filters?.date) {
        params.push(filters.date);
        query += ` AND date = $${params.length}`;
      }
      if (filters?.shift && filters.shift !== 'ALL') {
        params.push(filters.shift);
        query += ` AND shift_code = $${params.length}`;
      }

      query += ' ORDER BY date DESC, shift_code DESC;';

      const result = await client.query(query, params);
      let reports = result.rows.map(rowToShiftReport);

      // Client/JSON filters
      if (filters?.category && filters.category !== 'ALL') {
        reports = reports.filter(r => r.entries.some(e => e.category === filters.category));
      }
      if (filters?.surveillance && filters.surveillance !== 'ALL') {
        reports = reports.filter(r => r.entries.some(e => e.surveillanceType === filters.surveillance));
      }
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        reports = reports.filter(r =>
          r.outgoingSupervisor.toLowerCase().includes(q) ||
          r.incomingSupervisor.toLowerCase().includes(q) ||
          r.handoverRemarks.toLowerCase().includes(q) ||
          r.entries.some(e =>
            e.kksCode.toLowerCase().includes(q) ||
            e.systemName.toLowerCase().includes(q) ||
            e.description.toLowerCase().includes(q) ||
            e.procedureRef.toLowerCase().includes(q)
          )
        );
      }

      return reports;
    } catch (err: any) {
      console.warn('[PostgreSQL Engine] Query failed, falling back to memory:', err.message);
    }
  }

  // In-memory fallback
  let filtered = [...memoryReports];
  if (filters?.unit && filters.unit !== 'ALL') {
    filtered = filtered.filter(r => r.unit === filters.unit);
  }
  if (filters?.date) {
    filtered = filtered.filter(r => r.date === filters.date);
  }
  if (filters?.shift && filters.shift !== 'ALL') {
    filtered = filtered.filter(r => r.shiftCode === filters.shift);
  }
  if (filters?.category && filters.category !== 'ALL') {
    filtered = filtered.filter(r => r.entries.some(e => e.category === filters.category));
  }
  if (filters?.surveillance && filters.surveillance !== 'ALL') {
    filtered = filtered.filter(r => r.entries.some(e => e.surveillanceType === filters.surveillance));
  }
  if (filters?.search) {
    const q = filters.search.toLowerCase();
    filtered = filtered.filter(r =>
      r.outgoingSupervisor.toLowerCase().includes(q) ||
      r.incomingSupervisor.toLowerCase().includes(q) ||
      r.handoverRemarks.toLowerCase().includes(q) ||
      r.entries.some(e =>
        e.kksCode.toLowerCase().includes(q) ||
        e.systemName.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.procedureRef.toLowerCase().includes(q)
      )
    );
  }
  filtered.sort((a, b) => b.date.localeCompare(a.date) || b.shiftCode.localeCompare(a.shiftCode));
  return filtered;
}

export async function upsertReport(report: ShiftReport): Promise<ShiftReport> {
  if (!report.id) {
    report.id = `RNPP-RS-${report.date}-${report.unit.replace(' ', '')}-${report.shiftCode.replace(' ', '')}-${Date.now().toString(36)}`;
  }
  report.updatedAt = new Date().toISOString();
  if (!report.createdAt) {
    report.createdAt = new Date().toISOString();
  }

  if (isPostgresConnected) {
    try {
      const client = getPool();
      await client.query(`
        INSERT INTO shift_reports (
          id, unit, date, shift_code, incoming_supervisor, outgoing_supervisor,
          handover_remarks, primary_pressure_mpa, primary_temp_avg_c, boron_conc_g_kg,
          pressurizer_level_m, entries, full_data, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        ON CONFLICT (id) DO UPDATE SET
          unit = EXCLUDED.unit,
          date = EXCLUDED.date,
          shift_code = EXCLUDED.shift_code,
          incoming_supervisor = EXCLUDED.incoming_supervisor,
          outgoing_supervisor = EXCLUDED.outgoing_supervisor,
          handover_remarks = EXCLUDED.handover_remarks,
          primary_pressure_mpa = EXCLUDED.primary_pressure_mpa,
          primary_temp_avg_c = EXCLUDED.primary_temp_avg_c,
          boron_conc_g_kg = EXCLUDED.boron_conc_g_kg,
          pressurizer_level_m = EXCLUDED.pressurizer_level_m,
          entries = EXCLUDED.entries,
          full_data = EXCLUDED.full_data,
          updated_at = EXCLUDED.updated_at;
      `, [
        report.id,
        report.unit,
        report.date,
        report.shiftCode,
        report.incomingSupervisor,
        report.outgoingSupervisor,
        report.handoverRemarks || '',
        report.primaryPressureMpa ?? null,
        report.primaryTempAvgC ?? null,
        report.boronConcGKg ?? null,
        report.pressurizerLevelM ?? null,
        JSON.stringify(report.entries || []),
        JSON.stringify(report),
        report.createdAt,
        report.updatedAt,
      ]);
    } catch (err: any) {
      console.warn('[PostgreSQL Engine] Upsert failed, keeping in memory:', err.message);
    }
  }

  // Update memory store as well
  const idx = memoryReports.findIndex(r => r.id === report.id);
  if (idx >= 0) {
    memoryReports[idx] = report;
  } else {
    memoryReports.unshift(report);
  }

  return report;
}

export async function deleteReportById(id: string): Promise<number> {
  let count = 0;
  if (isPostgresConnected) {
    try {
      const client = getPool();
      const res = await client.query('DELETE FROM shift_reports WHERE id = $1;', [id]);
      count = res.rowCount || 0;
    } catch (err: any) {
      console.warn('[PostgreSQL Engine] Delete failed:', err.message);
    }
  }

  const initialLen = memoryReports.length;
  memoryReports = memoryReports.filter(r => r.id !== id);
  return count || (initialLen - memoryReports.length);
}

export async function batchDeleteReports(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  let count = 0;

  if (isPostgresConnected) {
    try {
      const client = getPool();
      const res = await client.query('DELETE FROM shift_reports WHERE id = ANY($1);', [ids]);
      count = res.rowCount || 0;
    } catch (err: any) {
      console.warn('[PostgreSQL Engine] Batch delete failed:', err.message);
    }
  }

  const idSet = new Set(ids);
  const initialLen = memoryReports.length;
  memoryReports = memoryReports.filter(r => !idSet.has(r.id));
  return count || (initialLen - memoryReports.length);
}

export async function purgeReportsOlderThanDays(days: number): Promise<number> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = cutoff.toISOString().split('T')[0];

  let count = 0;
  if (isPostgresConnected) {
    try {
      const client = getPool();
      const res = await client.query('DELETE FROM shift_reports WHERE date < $1;', [cutoffStr]);
      count = res.rowCount || 0;
    } catch (err: any) {
      console.warn('[PostgreSQL Engine] Purge failed:', err.message);
    }
  }

  const initialLen = memoryReports.length;
  memoryReports = memoryReports.filter(r => r.date >= cutoffStr);
  return count || (initialLen - memoryReports.length);
}

export async function truncateSelectiveRoutine(): Promise<number> {
  const allReports = await fetchAllReports();
  let truncatedCount = 0;

  for (const r of allReports) {
    const kept = r.entries.filter(e => e.surveillanceType !== 'None' || e.anomalyFlag);
    if (kept.length !== r.entries.length) {
      truncatedCount += (r.entries.length - kept.length);
      await upsertReport({
        ...r,
        entries: kept,
      });
    }
  }

  return truncatedCount;
}

export async function resetDatabaseToSeed(): Promise<number> {
  if (isPostgresConnected) {
    try {
      const client = getPool();
      await client.query('TRUNCATE TABLE shift_reports;');
      for (const report of INITIAL_SHIFT_REPORTS) {
        await upsertReport(report);
      }
    } catch (err: any) {
      console.warn('[PostgreSQL Engine] Reset failed:', err.message);
    }
  }

  memoryReports = JSON.parse(JSON.stringify(INITIAL_SHIFT_REPORTS));
  return memoryReports.length;
}
