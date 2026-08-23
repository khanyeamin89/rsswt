import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { ShiftReport, ActionCategory, SurveillanceType } from './src/types';
import { parseRawShiftTextLocally } from './src/utils/nlpParser';
import { 
  initDatabase, 
  getDbTelemetry, 
  fetchAllReports, 
  upsertReport, 
  deleteReportById, 
  batchDeleteReports, 
  purgeReportsOlderThanDays, 
  truncateSelectiveRoutine, 
  resetDatabaseToSeed 
} from './server/db';

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize PostgreSQL database connection & tables
  await initDatabase();

  app.use(express.json({ limit: '10mb' }));

  // --- API Endpoints ---

  // Health and telemetry check
  app.get('/api/health', async (req, res) => {
    const telemetry = await getDbTelemetry();
    res.json({
      status: 'ok',
      plant: 'Rooppur Nuclear Power Plant (RNPP)',
      system: 'Reactor Shop (RS) Digital Shift Log',
      database: telemetry,
      timestamp: new Date().toISOString(),
    });
  });

  // Database status endpoint
  app.get('/api/db-status', async (req, res) => {
    const telemetry = await getDbTelemetry();
    res.json(telemetry);
  });

  // Get all or filtered reports
  app.get('/api/reports', async (req, res) => {
    try {
      const { unit, date, search, shift, category, surveillance } = req.query;
      const reports = await fetchAllReports({
        unit: unit ? String(unit) : undefined,
        date: date ? String(date) : undefined,
        shift: shift ? String(shift) : undefined,
        category: category ? String(category) : undefined,
        surveillance: surveillance ? String(surveillance) : undefined,
        search: search ? String(search) : undefined,
      });
      res.json(reports);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create or update shift report (POST)
  app.post('/api/reports', async (req, res) => {
    try {
      const report: ShiftReport = req.body;
      if (!report || !report.unit || !report.date || !report.shiftCode) {
        return res.status(400).json({ error: 'Missing required report fields (unit, date, shiftCode)' });
      }

      const savedReport = await upsertReport(report);
      res.status(201).json(savedReport);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Update shift report (PUT)
  app.put('/api/reports/:id', async (req, res) => {
    try {
      const report: ShiftReport = req.body;
      if (!report) {
        return res.status(400).json({ error: 'Report body required' });
      }
      report.id = req.params.id;
      const savedReport = await upsertReport(report);
      res.json(savedReport);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Delete single report
  app.delete('/api/reports/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const deletedCount = await deleteReportById(id);
      res.json({ success: true, deleted: deletedCount });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Batch delete reports
  app.post('/api/reports/batch-delete', async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids)) {
        return res.status(400).json({ error: 'Expected ids array' });
      }
      const deletedCount = await batchDeleteReports(ids);
      res.json({ success: true, deleted: deletedCount });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Purge older than N days
  app.post('/api/reports/purge', async (req, res) => {
    try {
      const { days } = req.body;
      const daysNum = parseInt(days, 10) || 30;
      const purgedCount = await purgeReportsOlderThanDays(daysNum);
      res.json({ success: true, purged: purgedCount });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Selective truncation: purge routine entries keeping surveillance tests
  app.post('/api/reports/truncate-selective', async (req, res) => {
    try {
      const truncatedEntries = await truncateSelectiveRoutine();
      res.json({ success: true, truncatedEntriesCount: truncatedEntries });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Factory re-seed
  app.post('/api/reports/reset', async (req, res) => {
    try {
      const count = await resetDatabaseToSeed();
      res.json({ success: true, count });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // AI-powered shift log parser
  app.post('/api/parse-log', async (req, res) => {
    const { rawText, unit, shiftName } = req.body;

    if (!rawText || typeof rawText !== 'string') {
      return res.status(400).json({ error: 'rawText is required' });
    }

    const ai = getGeminiClient();

    // If Gemini is available, attempt structured extraction
    if (ai) {
      try {
        const prompt = `You are a Senior Nuclear Reactor Shop (RS) Operations Specialist for Rooppur NPP (VVER-1200 / AES-2006 Reactor Shop).
Analyze the following unstructured operator shift notes (may contain Russian, English, or Bengali technical jargon).

Extract structured log events following DIN 6779 / IEC 81346 KKS standards for VVER-1200:
- KKS code prefixes: 10JAA / 20JAA (RPV), 10JEF / 20JEF (RCP Sets 1-4), 10JEC / 20JEC (Pressurizer), 10JEB / 20JEB (Steam Generators), 10KBA / 20KBA (Volume Control / Water Chemistry), 10KTH / 20KTH (Main Steam), 10JNA / 20JNA (HP-ECCS), 10JNG / 20JNG (LP-ECCS / RHR).
- Action classifications: "Switching", "Maintenance", "Surveillance Testing", "Sampling", "Readings", "Anomalies".
- Surveillance Test Types: "HT" (Hydrostatic Testing), "PT" (Pneumatic Testing), "PIC" (Periodic Instrumentation Calibration), "PPIA" (Pre-Operational Integrated Actuation), or "None".
- Parameters: label, numeric value, unit (e.g. MPa, bar, °C, m³/h, g/kg, mm/s, %, m).
- Procedures / Programs: PRG-*, REG-*, SOP-*, CHEM-*, PM-*, WO-*, ANOM-*.

Target Unit: ${unit || 'Unit 1'}, Shift: ${shiftName || 'Shift 1'}.
Shift Notes to parse:
"""
${rawText}
"""`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.7-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                handoverRemarks: { type: Type.STRING, description: 'Executive summary for shift handover' },
                primaryPressureMpa: { type: Type.NUMBER, description: 'Estimated or stated primary circuit pressure in MPa' },
                primaryTempAvgC: { type: Type.NUMBER, description: 'Average primary coolant temperature in °C' },
                boronConcGKg: { type: Type.NUMBER, description: 'Boron concentration in g/kg H3BO3' },
                pressurizerLevelM: { type: Type.NUMBER, description: 'Pressurizer level in meters' },
                entries: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      timestamp: { type: Type.STRING, description: 'Time in HH:MM format' },
                      kksCode: { type: Type.STRING, description: 'VVER-1200 KKS identifier' },
                      systemName: { type: Type.STRING, description: 'English name of reactor system' },
                      category: {
                        type: Type.STRING,
                        enum: ['Switching', 'Maintenance', 'Surveillance Testing', 'Sampling', 'Readings', 'Anomalies'],
                      },
                      surveillanceType: {
                        type: Type.STRING,
                        enum: ['HT', 'PT', 'PIC', 'PPIA', 'None'],
                      },
                      procedureRef: { type: Type.STRING, description: 'Standard procedure or program reference' },
                      parameters: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            label: { type: Type.STRING },
                            value: { type: Type.STRING },
                            unit: { type: Type.STRING },
                          },
                          required: ['label', 'value', 'unit'],
                        },
                      },
                      description: { type: Type.STRING, description: 'Operational description and findings' },
                      operatorName: { type: Type.STRING },
                      anomalyFlag: { type: Type.BOOLEAN },
                      status: {
                        type: Type.STRING,
                        enum: ['COMPLETED', 'IN_PROGRESS', 'HOLD_POINT', 'ACCEPTED'],
                      },
                    },
                    required: ['timestamp', 'kksCode', 'systemName', 'category', 'surveillanceType', 'description'],
                  },
                },
              },
              required: ['entries'],
            },
          },
        });

        const parsedJson = JSON.parse(response.text || '{}');
        return res.json({
          source: 'gemini-ai',
          ...parsedJson,
        });
      } catch (err) {
        console.warn('Gemini API call encountered an error, using local fallback parser:', err);
      }
    }

    // Local deterministic fallback
    const fallbackOutput = parseRawShiftTextLocally(rawText);
    res.json({
      source: 'local-regex-engine',
      ...fallbackOutput,
    });
  });

  // Plant stats endpoint
  app.get('/api/stats', async (req, res) => {
    const { unit } = req.query;
    let filtered = await fetchAllReports({
      unit: unit && unit !== 'ALL' ? String(unit) : undefined,
    });

    const byCategory: Record<ActionCategory, number> = {
      'Switching': 0,
      'Maintenance': 0,
      'Surveillance Testing': 0,
      'Sampling': 0,
      'Readings': 0,
      'Anomalies': 0,
    };

    const bySurveillance: Record<SurveillanceType, number> = {
      'HT': 0,
      'PT': 0,
      'PIC': 0,
      'PPIA': 0,
      'None': 0,
    };

    const byShift: Record<string, number> = {
      'Shift 1': 0,
      'Shift 2': 0,
      'Shift 3': 0,
    };

    const kksCounts: Record<string, { count: number; name: string }> = {};
    let totalEntries = 0;
    let anomaliesCount = 0;

    filtered.forEach(report => {
      byShift[report.shiftCode] = (byShift[report.shiftCode] || 0) + report.entries.length;

      report.entries.forEach(entry => {
        totalEntries++;
        if (entry.category in byCategory) {
          byCategory[entry.category]++;
        }
        if (entry.surveillanceType in bySurveillance) {
          bySurveillance[entry.surveillanceType]++;
        }
        if (entry.anomalyFlag || entry.category === 'Anomalies') {
          anomaliesCount++;
        }

        const prefix = entry.kksCode.substring(0, 5) || entry.kksCode;
        if (!kksCounts[prefix]) {
          kksCounts[prefix] = { count: 0, name: entry.systemName };
        }
        kksCounts[prefix].count++;
      });
    });

    const topKks = Object.entries(kksCounts)
      .map(([kks, data]) => ({ kks, count: data.count, name: data.name }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    res.json({
      totalReports: filtered.length,
      totalEntries,
      byCategory,
      bySurveillance,
      byShift,
      topKks,
      anomaliesCount,
    });
  });

  // --- Vite Middleware Configuration ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Rooppur NPP Reactor Shop] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
