# Diagramas editables de Cinder-CSPM

Estos diagramas reflejan la implementación documentada en el informe final. Los bloques
pueden importarse como Mermaid o reconstruirse en Lucidchart conservando los mismos nombres
y relaciones.

## 1. Arquitectura general

```mermaid
flowchart LR
  User[Usuario] --> UI[Frontend React + TypeScript]
  UI -->|HTTPS / JSON v1| API[API Express]

  subgraph Backend[Host del backend - limite de confianza]
    API --> Selector{Selector de conector}
    Selector -->|CINDER_GCP_CONNECTOR=gcp| GCP[Cloud Asset Inventory]
    Selector -->|CINDER_GCP_CONNECTOR=floci| Floci[Floci GCP local]
    GCP --> Normalize[Coleccion normalizada]
    Floci --> Normalize
    Normalize --> Engine[Motor de reglas deterministas]
    Engine --> Snapshot[CSPMDataSnapshot v1]
    Snapshot --> Store[(PostgreSQL)]
    Store --> API
    Snapshot --> Alerts[Despachador webhook]
  end

  ADC[Application Default Credentials] -. solo backend .-> GCP
  Alerts -->|HTTPS + X-Cinder-Event-Id| Receiver[Sistema receptor]

  classDef boundary fill:#eff6ff,stroke:#2563eb,color:#0f172a;
  classDef data fill:#ecfdf5,stroke:#059669,color:#0f172a;
  class UI,API,Selector,GCP,Floci,Normalize,Engine,Snapshot,Alerts boundary;
  class Store,ADC,Receiver data;
```

Notas para Lucidchart:

- Colocar `Frontend` fuera del limite de confianza del backend.
- ADC no se comunica con el navegador.
- Cloud Asset Inventory y Floci convergen en el mismo contrato normalizado.
- PostgreSQL conserva snapshots, estados y reservas de webhook.

## 2. Flujo de un escaneo

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant UI as Frontend
  participant API as API Express
  participant C as Conector GCP/Floci
  participant E as Motor de deteccion
  participant DB as PostgreSQL
  participant W as Webhook

  U->>UI: Solicita evaluacion
  UI->>API: GET /api/v1/gcp/dashboard
  API->>C: collectSecurityAssets()
  C-->>API: activos + configuracion + IAM
  API->>E: runDetection(collection)
  E-->>API: hallazgos + controles + evidencia
  API->>API: createLiveSnapshot()
  API->>DB: BEGIN + upserts + resolucion + snapshot
  DB-->>API: historial y tendencia
  API->>W: dispatch(snapshot)
  W-->>API: entregados / deduplicados / fallidos
  API-->>UI: CSPMDataSnapshot v1
  UI-->>U: recursos, hallazgos, escaneos y cumplimiento
```

## 3. Modelo de datos

```mermaid
erDiagram
  CSPM_PROJECTS ||--o{ CSPM_SCAN_RUNS : ejecuta
  CSPM_PROJECTS ||--o{ CSPM_RESOURCES : contiene
  CSPM_PROJECTS ||--o{ CSPM_FINDINGS : registra
  CSPM_SCAN_RUNS ||--|| CSPM_SNAPSHOT_HISTORY : conserva
  CSPM_SCAN_RUNS ||--o{ CSPM_SCAN_FINDINGS : observa
  CSPM_FINDINGS ||--o{ CSPM_SCAN_FINDINGS : aparece_en
  CSPM_SCAN_RUNS ||--o{ CSPM_ALERT_DELIVERIES : origina
  CSPM_FINDINGS ||--o{ CSPM_ALERT_DELIVERIES : notifica

  CSPM_PROJECTS {
    text project_id PK
    text display_name
    text source
    timestamptz updated_at
  }
  CSPM_SCAN_RUNS {
    text scan_id PK
    text project_id FK
    text status
    int findings_count
    int posture_score
    timestamptz completed_at
    jsonb payload
  }
  CSPM_RESOURCES {
    text project_id FK
    text resource_id
    text service
    text status
    jsonb payload
  }
  CSPM_FINDINGS {
    text project_id FK
    text finding_id
    text rule_id
    text severity
    text status
    timestamptz first_seen_at
    timestamptz last_seen_at
    timestamptz resolved_at
    jsonb evidence
  }
  CSPM_SCAN_FINDINGS {
    text scan_id FK
    text project_id FK
    text finding_id FK
    timestamptz observed_at
  }
  CSPM_SNAPSHOT_HISTORY {
    text scan_id PK
    text project_id FK
    timestamptz generated_at
    jsonb snapshot
  }
  CSPM_ALERT_DELIVERIES {
    text event_id PK
    text finding_id FK
    text scan_id FK
    text status
    int attempt_count
    int http_status
    timestamptz delivered_at
  }
```

Convenciones:

- Azul: componentes de aplicacion.
- Verde: persistencia, credenciales o integraciones externas.
- Linea continua: flujo de datos.
- Linea punteada: dependencia de autenticacion.
- Cardinalidades: `1:N` para historial y `1:1` entre ejecucion y snapshot completo.
