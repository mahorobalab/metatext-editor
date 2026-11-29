import type { CsvFilePayload, FileSystemAdapter } from '@metatext-editor/core';

export const SPEC_SETTING_CSV = [
  'A-9,MH-TranStroke,History & Presets,Presets,PresetSlotsAndLauncher,Save & switch presets (up to 4 slots) with preset notifications & launcher',
  'A-10,MH-TranStroke,Keyboard & Mouse,Keyboard,DynamicKeyStrokeDisplay,Dynamic keystroke overlay displaying pressed keys in real time',
  'A-11,MH-TranStroke,Keyboard & Mouse,Display,HideAppLogoBadge,Hide the application logo badge in the top-right corner',
  'A-12,MH-TranStroke,Keyboard & Mouse,Mouse,CustomizeMouseColor,Customize mouse highlight color with color picker & presets',
  'B-1,MH-NewsTicker,General & Appearance,Display,TickerBarDisplay,Top/bottom screen ticker bar (AppBar docking or floating overlay)',
  'B-2,MH-NewsTicker,General & Appearance,Display,LedDotMatrixTheme,LED signboard and retro LCD dot-matrix display themes',
  'B-3,MH-NewsTicker,Feeds,Feeds,FeedManagementAndOpml,RSS/Atom feed management with URL auto-discovery & OPML import/export',
  'B-4,MH-NewsTicker,General & Appearance,Filter,WordFilterAndUnread,Highlight keywords, mute keywords, and unread-only filter',
  'B-5,MH-NewsTicker,Reader,Viewing,HoverReaderSimple,Hover preview (simple / rich HTML) & built-in article reader',
  'B-6,MH-NewsTicker,Reader,Viewing,HoverReaderWebView2,WebView2 mini-browser article preview',
  'B-7,MH-NewsTicker,Text-to-Speech,Audio,SpeechReadAloudAivis,Read news articles aloud via AivisSpeech integration',
  'B-8,MH-NewsTicker,External RSS (Beta),Sync,ExternalRssAndSync,External RSS service integration (beta) & multi-PC data sync',
  'C-1,MH-HachaMechaType,Performance,Play,PlayImprovisedMelody,Improvised melody playback (musical scales, built-in synth, external MIDI OUT)',
  'C-2,MH-HachaMechaType,Performance,Play,PlayAutoBacking,Automatic accompaniment playback with preset backing tracks',
  'C-3,MH-HachaMechaType,Performance,Play,PlayClassicAutoSong,Classic song auto-progression mode (Canon, Hallelujah, etc.)',
  'C-4,MH-HachaMechaType,Performance,Play,PlayGimmicks,Performance gimmicks (arpeggio, drum fill, fanfare effects)',
  'C-5,MH-HachaMechaType,Performance,Play,PlayMouseAdlibAndTap,Mouse ad-lib & tap playback (left/right click and wheel support)',
  'C-6,MH-HachaMechaType,Performance,Recording,RecordMicRealtimeScale,Real-time mic recording & pitch-scaled vocal sample generation',
].join('\r\n');

export const SPEC_SETTING_META = `{
  "$schema": "https://mahorobalab.github.io/metatext-spec/schemas/v1/metatext.schema.json",
  "version": "1.0",
  "format": "csv",

  // Example of a headerless specification CSV
  "csv": {
    "hasHeader": false,
    "encoding": "utf-8",
    "lineEnding": "crlf"
  },

  "table": {
    "fontFamily": "'Segoe UI', 'Yu Gothic UI', sans-serif",
    "fontSize": 13,
    "defaultRowHeight": 28
  },

  "styles": {
    "appBlue": { "backgroundColor": "rgba(59, 130, 246, 0.16)" },
    "appGreen": { "backgroundColor": "rgba(16, 185, 129, 0.16)" },
    "appAmber": { "backgroundColor": "rgba(245, 158, 11, 0.16)" },
    "codeCell": { "fontFamily": "'Consolas', monospace" },
    "noteHighlight": { "backgroundColor": "rgba(250, 204, 21, 0.16)", "italic": true }
  },

  "columns": {
    "0": {
      "label": "ID",
      "width": 72,
      "align": "center",
      "readonly": true,
      "style": { "bold": true }
    },
    "1": {
      "label": "App",
      "width": 160
    },
    "2": {
      "label": "Category",
      "width": 150
    },
    "3": {
      "label": "Subcategory",
      "width": 110
    },
    "4": {
      "label": "Setting Key",
      "width": 210,
      "style": "codeCell"
    },
    "5": {
      // Keep the description column wide for longer text
      "label": "Description",
      "width": 440,
      "wrap": true
    }
  },

  // Color-code rows by app (stays aligned even when sorted)
  "rules": [
    {
      "name": "MH-TranStroke",
      "when": { "column": "1", "operator": "equals", "value": "MH-TranStroke" },
      "style": "appBlue"
    },
    {
      "name": "MH-NewsTicker",
      "when": { "column": "1", "operator": "equals", "value": "MH-NewsTicker" },
      "style": "appGreen"
    },
    {
      "name": "MH-HachaMechaType",
      "when": { "column": "1", "operator": "equals", "value": "MH-HachaMechaType" },
      "style": "appAmber"
    }
  ],

  "ranges": [
    { "ref": "4:2..5:3", "style": "noteHighlight" }
  ],

  "rows": {
    "0": { "height": 40 }
  }
}
`;

export function generateLargeCsvBytes(rowCount = 100_000): Uint8Array {
  const apps = ['MH-TranStroke', 'MH-NewsTicker', 'MH-HachaMechaType', 'MH-CatEye'];
  const statuses = ['done', 'wip', 'todo', 'review'];
  const lines: string[] = new Array(rowCount + 1);
  lines[0] = 'id,app,category,status,key,priority,owner,description';

  for (let i = 1; i <= rowCount; i++) {
    const app = apps[i % apps.length];
    const status = statuses[i % statuses.length];
    lines[i] =
      `ROW-${String(i).padStart(6, '0')},${app},Cat-${i % 12},${status},SettingKey_${i},${(i % 5) + 1},dev${(i % 4) + 1},Sample description text for row #${i} to verify 60fps Canvas scrolling`;
  }
  return new TextEncoder().encode(lines.join('\n'));
}

export const LARGE_CSV_META = `{
  "$schema": "https://mahorobalab.github.io/metatext-spec/schemas/v1/metatext.schema.json",
  "version": "1.0",
  "format": "csv",
  // Metadata for 100k-row benchmark
  "csv": { "hasHeader": true },
  "table": { "defaultRowHeight": 26 },
  "styles": {
    "done": { "backgroundColor": "rgba(16, 185, 129, 0.16)" },
    "wip": { "backgroundColor": "rgba(59, 130, 246, 0.16)" },
    "review": { "backgroundColor": "rgba(245, 158, 11, 0.16)" }
  },
  "columns": {
    "id": { "width": 110, "readonly": true, "style": { "bold": true } },
    "app": { "width": 150 },
    "status": { "width": 90, "align": "center" },
    "description": { "width": 380 }
  },
  "rules": [
    { "when": { "column": "status", "operator": "equals", "value": "done" }, "style": "done" },
    { "when": { "column": "status", "operator": "equals", "value": "wip" }, "style": "wip" },
    { "when": { "column": "status", "operator": "equals", "value": "review" }, "style": "review" }
  ]
}
`;

function triggerBrowserDownload(fileName: string, bytes: Uint8Array): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const lower = fileName.toLowerCase();
  const mimeType =
    lower.endsWith('.jsonl') || lower.endsWith('.ndjson')
      ? 'application/x-ndjson;charset=utf-8'
      : lower.endsWith('.log') || lower.endsWith('.txt')
        ? 'text/plain;charset=utf-8'
        : 'text/csv;charset=utf-8';
  const blob = new Blob([copy], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const EVENTS_JSONL = [
  JSON.stringify({
    timestamp: '2026-11-26T05:00:01.120Z',
    level: 'INFO',
    service: 'auth-api',
    user: { id: 'usr_001', plan: 'pro' },
    metrics: { latency_ms: 42, status: 200 },
    tags: ['login', 'oauth'],
    message: 'User session issued',
  }),
  JSON.stringify({
    timestamp: '2026-11-26T05:00:04.580Z',
    level: 'WARN',
    service: 'billing-worker',
    user: { id: 'usr_014', plan: 'team' },
    metrics: { latency_ms: 615, status: 200 },
    tags: ['stripe', 'slow'],
    message: 'Payment webhook slower than SLA (615ms)',
  }),
  JSON.stringify({
    timestamp: '2026-11-26T05:00:07.902Z',
    level: 'ERROR',
    service: 'search-proxy',
    user: { id: 'usr_022', plan: 'enterprise' },
    metrics: { latency_ms: 2014, status: 504 },
    tags: ['timeout', 'upstream'],
    error: { code: 'UPSTREAM_TIMEOUT', retryable: true },
    message: 'Vector search upstream timed out after 2000ms',
  }),
  JSON.stringify({
    timestamp: '2026-11-26T05:00:09.044Z',
    level: 'INFO',
    service: 'search-proxy',
    user: { id: 'usr_022', plan: 'enterprise' },
    metrics: { latency_ms: 118, status: 200 },
    tags: ['retry', 'recovered'],
    message: 'Retry succeeded on replica node #2',
  }),
  JSON.stringify({
    timestamp: '2026-11-26T05:00:12.310Z',
    level: 'ERROR',
    service: 'ingest-pipeline',
    user: { id: 'usr_007', plan: 'pro' },
    metrics: { latency_ms: 88, status: 422 },
    tags: ['validation'],
    error: { code: 'INVALID_PAYLOAD', retryable: false },
    message: 'Missing required field "schema_version" in batch event',
  }),
  JSON.stringify({
    timestamp: '2026-11-26T05:00:15.775Z',
    level: 'INFO',
    service: 'ingest-pipeline',
    user: { id: 'usr_099', plan: 'free' },
    metrics: { latency_ms: 19, status: 202 },
    tags: ['accepted'],
    message: 'Enqueued 250 telemetry records',
  }),
].join('\n');

export const EVENTS_JSONL_META = `{
  "$schema": "https://mahorobalab.github.io/metatext-spec/schemas/v1/metatext.schema.json",
  "version": "1.0",
  "format": "jsonl",
  "readOnly": true,

  // Flatten nested keys up to depth 2; protect raw logs with Read-Only mode
  "jsonl": {
    "flattenDepth": 2,
    "arrayMode": "json",
    "encoding": "utf-8",
    "lineEnding": "lf"
  },

  "table": {
    "fontFamily": "'Consolas', 'Courier New', monospace",
    "fontSize": 12,
    "defaultRowHeight": 26
  },

  "view": {
    "filterPresets": [
      { "name": "Errors Only", "query": "level:ERROR", "contextRows": 1 },
      { "name": "Slow (>= 500ms)", "query": "metrics.latency_ms:>=500" }
    ],
    "markers": [
      { "row": 2, "color": "rose", "note": "Upstream timeout spike" }
    ]
  },

  "styles": {
    "errorRow": { "backgroundColor": "rgba(244, 63, 94, 0.18)" },
    "warnRow": { "backgroundColor": "rgba(245, 158, 11, 0.18)" }
  },

  "columns": {
    "timestamp": { "label": "Time", "width": 195 },
    "level": { "label": "Level", "width": 75, "align": "center" },
    "service": { "label": "Service", "width": 135 },
    "user.id": { "label": "User ID", "width": 95 },
    "user.plan": { "label": "Plan", "width": 95 },
    "metrics.latency_ms": { "label": "Latency(ms)", "width": 100, "align": "right" },
    "metrics.status": { "label": "HTTP", "width": 70, "align": "center" },
    "error.code": { "label": "Error Code", "width": 165 },
    "message": { "label": "Message", "width": 340 }
  },

  "rules": [
    {
      "name": "ERROR row highlight",
      "target": "row",
      "when": { "column": "level", "operator": "equals", "value": "ERROR" },
      "style": "errorRow"
    },
    {
      "name": "WARN row highlight",
      "target": "row",
      "when": { "column": "level", "operator": "equals", "value": "WARN" },
      "style": "warnRow"
    }
  ]
}
`;

export const APP_LOG = [
  '=== MetaText Service v0.1.0 started on port 8080 ===',
  '2026-11-26 08:00:01.102 [INFO] app.Bootstrap - Configuration loaded from /etc/metatext/config.jsonc',
  '2026-11-26 08:00:02.340 [INFO] auth.TokenService - JWKS cache warmed up (4 keys)',
  '2026-11-26 08:00:05.812 [WARN] db.ConnectionPool - Active connections reached 85% of pool limit (17/20)',
  '2026-11-26 08:00:09.044 [ERROR] db.ConnectionPool - Failed to acquire database connection after 3000ms',
  '\tat db.ConnectionPool.acquire(ConnectionPool.java:142)',
  '\tat api.OrderController.createOrder(OrderController.java:88)',
  'Caused by: java.net.SocketTimeoutException: connect timed out',
  '2026-11-26 08:00:10.501 [INFO] db.ConnectionPool - Replica failover succeeded on read-node-2',
  '2026-11-26 08:00:12.118 [WARN] worker.RetryQueue - Retrying job #4092 (attempt 2/5)',
  '2026-11-26 08:00:14.775 [INFO] worker.RetryQueue - Job #4092 completed in 184ms',
  '2026-11-26 08:00:18.920 [ERROR] billing.Webhook - Signature verification failed for event evt_9912',
].join('\n');

export const APP_LOG_META = `{
  "$schema": "https://mahorobalab.github.io/metatext-spec/schemas/v1/metatext.schema.json",
  "version": "1.0",
  "format": "log",
  "readOnly": true,

  // Split plain log lines into timestamp / level / logger / message & fold Java stack traces
  "log": {
    "linePattern": "^(?<timestamp>\\\\d{4}-\\\\d{2}-\\\\d{2}[T ]\\\\d{2}:\\\\d{2}:\\\\d{2}(?:\\\\.\\\\d+)?)\\\\s+\\\\[(?<level>[A-Z]+)\\\\]\\\\s+(?<logger>[\\\\w.-]+)\\\\s+-\\\\s+(?<message>.*)$",
    "columnNames": ["timestamp", "level", "logger", "message"],
    "timestampColumn": "timestamp",
    "levelColumn": "level",
    "multilinePattern": "^(\\\\s+at\\\\s+|Caused by:)",
    "wordWrap": false,
    "encoding": "utf-8"
  },

  "table": {
    "fontFamily": "'Consolas', 'Courier New', monospace",
    "fontSize": 12,
    "defaultRowHeight": 24
  },

  "view": {
    "filterPresets": [
      { "name": "Errors + Context", "query": "level:ERROR", "contextRows": 1 },
      { "name": "Warnings & Errors", "query": "level:ERROR OR level:WARN", "contextRows": 1 }
    ],
    "markers": [
      { "row": 4, "color": "rose", "note": "DB pool timeout + stack trace" }
    ]
  },

  "styles": {
    "errorRow": { "backgroundColor": "rgba(244, 63, 94, 0.18)" },
    "warnRow": { "backgroundColor": "rgba(245, 158, 11, 0.18)" }
  },

  "columns": {
    "timestamp": { "label": "Time", "width": 185 },
    "level": { "label": "Level", "width": 75, "align": "center" },
    "logger": { "label": "Logger", "width": 165 },
    "message": { "label": "Message", "width": 480 },
    "_raw": { "label": "Raw Fallback", "width": 320 }
  },

  "rules": [
    {
      "name": "ERROR row highlight",
      "target": "row",
      "when": { "column": "level", "operator": "equals", "value": "ERROR" },
      "style": "errorRow"
    },
    {
      "name": "WARN row highlight",
      "target": "row",
      "when": { "column": "level", "operator": "equals", "value": "WARN" },
      "style": "warnRow"
    }
  ]
}
`;

export function createMemoryAdapter(initial: CsvFilePayload): FileSystemAdapter {
  let csvBytes = initial.csvBytes;
  let metaText = initial.metaText;
  const fileName = initial.fileName;

  return {
    async load() {
      // Return a copy so zero-copy Worker ArrayBuffer transfer never detaches stored bytes
      return { fileName, csvBytes: csvBytes.slice(), metaText };
    },
    async saveCsv(bytes: Uint8Array) {
      csvBytes = bytes.slice();
      triggerBrowserDownload(fileName, csvBytes);
    },
    async saveMeta(text: string) {
      metaText = text;
    },
  };
}

export function createFileAdapter(
  file: File,
  initialMetaText: string | null = null,
): FileSystemAdapter {
  let savedBytes: Uint8Array | null = null;
  let metaText = initialMetaText;

  return {
    async load() {
      const csvBytes = savedBytes
        ? savedBytes.slice()
        : new Uint8Array(await file.arrayBuffer());
      return { fileName: file.name, csvBytes, metaText };
    },
    async saveCsv(bytes: Uint8Array) {
      savedBytes = bytes.slice();
      triggerBrowserDownload(file.name, savedBytes);
    },
    async saveMeta(text: string) {
      metaText = text;
    },
  };
}
