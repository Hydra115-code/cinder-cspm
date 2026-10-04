# Cinder-CSPM

> Cloud Security Posture Management platform for Google Cloud Platform.

Mini-CSPM es una plataforma de auditoría automatizada de seguridad para infraestructura desplegada en Google Cloud Platform.

El objetivo del proyecto es analizar de forma periódica la configuración de recursos cloud, detectar configuraciones inseguras mediante reglas basadas en estándares como CIS Benchmark, clasificarlas por severidad, conservar un historial de hallazgos y generar alertas ante riesgos relevantes.

El proyecto se desarrolla inicialmente sobre **Google Cloud Platform**, con una arquitectura orientada a seguridad, automatización, Infrastructure as Code y prácticas DevSecOps.

---

# Objetivo

Construir una plataforma capaz de:

- Descubrir recursos dentro de un proyecto de GCP.
- Analizar configuraciones de seguridad.
- Detectar misconfigurations.
- Evaluar reglas basadas en CIS Benchmark.
- Clasificar findings por severidad.
- Conservar evidencia e histórico de escaneos.
- Visualizar la postura de seguridad mediante un dashboard.
- Generar alertas ante hallazgos críticos.
- Validar resultados contra entornos de prueba conocidos.
- Mantener acceso de solo lectura sobre la infraestructura auditada.

---

# Alcance inicial

Mini-CSPM analizará inicialmente recursos relacionados con:

- Cloud Storage
- Compute Engine
- Firewall Rules
- IAM
- Cloud Asset Inventory

Posteriormente podrán añadirse módulos para:

- Cloud SQL
- Cloud KMS
- Logging
- Kubernetes / GKE
- Networking
- Organization Policies

---

# ¿Qué hace Mini-CSPM?

```text
Google Cloud Project
        │
        ▼
Resource Discovery
        │
        ▼
Configuration Collection
        │
        ▼
Security Policy Evaluation
        │
        ▼
Finding Classification
        │
        ▼
Persistence
        │
        ├───────────────┐
        ▼               ▼
Security Dashboard    Alerts
        │
        ▼
Historical Analysis
```

La plataforma consulta la configuración de los recursos mediante las APIs oficiales de Google Cloud.

Después, los recursos son normalizados y enviados al motor de políticas para determinar si existe alguna configuración insegura.

Los hallazgos son almacenados junto con su:

- recurso afectado,
- regla incumplida,
- severidad,
- evidencia,
- fecha de detección,
- estado,
- recomendación de remediación.

---

# ¿Qué NO hace?

Mini-CSPM está diseñado principalmente como una plataforma de **detección y auditoría**.

Por defecto:

- No modifica automáticamente infraestructura auditada.
- No elimina recursos.
- No cambia configuraciones IAM.
- No ejecuta pentesting.
- No explota vulnerabilidades.
- No analiza malware dentro de máquinas virtuales.
- No reemplaza un SIEM.
- No reemplaza un EDR.
- No reemplaza Google Security Command Center.

El scanner utilizará identidades con permisos de solo lectura siguiendo el principio de **mínimo privilegio**.

---

# Arquitectura

## Arquitectura general

```mermaid
flowchart TB

    USER[Security Analyst]

    USER --> UI

    subgraph FRONTEND["Presentation Layer"]
        UI["React + Vite Dashboard<br/>TypeScript + Tailwind CSS"]
    end

    UI --> API

    subgraph APPLICATION["Application Layer"]
        API["FastAPI<br/>REST API"]
    end

    API --> DB
    API --> PUBSUB

    subgraph SCANNING["Scanning Layer"]
        SCHEDULER["Cloud Scheduler"]
        JOB["Cloud Run Jobs<br/>Scanner Engine"]
        COLLECTORS["GCP Collectors<br/>Storage / Compute / IAM / Asset Inventory"]
    end

    SCHEDULER --> JOB
    JOB --> COLLECTORS

    COLLECTORS --> GCP

    subgraph CLOUD["Audited Google Cloud Project"]
        GCP["Google Cloud APIs"]
    end

    COLLECTORS --> POLICY

    subgraph SECURITY["Policy Engine"]
        POLICY["OPA + Rego"]
        CIS["CIS Benchmark Rules"]
        CIS --> POLICY
    end

    POLICY --> FINDINGS["Finding Engine"]

    FINDINGS --> DB
    FINDINGS --> PUBSUB

    subgraph DATA["Data Layer"]
        DB["Cloud SQL<br/>PostgreSQL"]
        STORAGE["Cloud Storage<br/>Evidence / Reports"]
    end

    FINDINGS --> STORAGE

    subgraph EVENTS["Event Layer"]
        PUBSUB["Pub/Sub"]
        ALERTS["Email / Webhook Alerts"]
    end

    PUBSUB --> ALERTS

    subgraph OBSERVABILITY["Observability"]
        LOGGING["Cloud Logging"]
        MONITORING["Cloud Monitoring"]
    end

    API --> LOGGING
    JOB --> LOGGING
    LOGGING --> MONITORING
```

---

# Flujo funcional

El funcionamiento principal de Mini-CSPM sigue cinco etapas.

```mermaid
flowchart LR

    A["1. Conexión<br/>GCP APIs"]

    B["2. Detección<br/>CIS + OPA/Rego"]

    C["3. Clasificación<br/>y persistencia"]

    D["4. Dashboard<br/>y alertas"]

    E["5. Validación<br/>y métricas"]

    A --> B
    B --> C
    C --> D
    D --> E
```

## 1. Conexión con Google Cloud

El scanner utiliza las APIs oficiales de Google Cloud mediante una Service Account con permisos de solo lectura.

```text
Service Account
      │
      ├── Cloud Asset Inventory
      ├── Cloud Storage
      ├── Compute Engine
      └── IAM
```

El objetivo de esta etapa es obtener un inventario normalizado de los recursos existentes dentro del proyecto auditado.

---

## 2. Motor de detección

Los recursos descubiertos son evaluados utilizando reglas de seguridad. La primera versión funcional usa un motor determinista en TypeScript; OPA/Rego permanece como evolución prevista cuando el catálogo de políticas requiera versionado y distribución independientes.

```text
GCP Resource
     │
     ▼
Collector
     │
     ▼
Normalization
     │
     ▼
Motor determinista
     │
     ▼
Security Rule
     │
     ├── PASS
     │
     └── FAIL
           │
           ▼
        Finding
```

Las reglas estarán basadas inicialmente en controles seleccionados de **CIS Benchmark para Google Cloud**.

Ejemplos:

```text
Storage Bucket
      │
      ▼
¿allUsers tiene acceso?
      │
  ┌───┴───┐
  │       │
 NO      YES
  │       │
 PASS   FINDING
          │
          ▼
       HIGH
```

---

# Ejemplos de detecciones

Mini-CSPM podrá detectar inicialmente:

### Cloud Storage

- Buckets públicos.
- Acceso mediante `allUsers`.
- Acceso mediante `allAuthenticatedUsers`.
- Public Access Prevention deshabilitado.

### Compute Engine

- Firewall SSH abierto a `0.0.0.0/0`.
- Firewall RDP abierto a `0.0.0.0/0`.
- Reglas de firewall excesivamente permisivas.
- Máquinas virtuales expuestas públicamente.

### IAM

- Roles primitivos como Owner o Editor.
- Service Accounts con privilegios excesivos.
- Asignaciones IAM públicas.
- Configuraciones contrarias al principio de mínimo privilegio.

---

# Modelo de un Finding

Un hallazgo generado por el sistema podría seguir una estructura similar a:

```json
{
  "finding_id": "GCP_STORAGE_001",
  "title": "Public Cloud Storage Bucket",
  "resource_type": "storage.googleapis.com/Bucket",
  "resource": "production-data",
  "severity": "HIGH",
  "framework": "CIS Google Cloud",
  "status": "OPEN",
  "evidence": {
    "member": "allUsers",
    "role": "roles/storage.objectViewer"
  },
  "detected_at": "2026-10-15T22:35:00Z",
  "remediation": "Remove public IAM bindings and enforce Public Access Prevention."
}
```

---

# Flujo de un escaneo

```mermaid
sequenceDiagram

    participant Scheduler as Cloud Scheduler
    participant Scanner as Cloud Run Job
    participant GCP as Google Cloud APIs
    participant OPA as OPA / Rego
    participant DB as PostgreSQL
    participant Events as Pub/Sub
    participant UI as Dashboard

    Scheduler->>Scanner: Start security scan

    Scanner->>GCP: Discover resources

    GCP-->>Scanner: Resource configurations

    Scanner->>OPA: Evaluate resources

    OPA-->>Scanner: Policy results

    Scanner->>DB: Store scan

    Scanner->>DB: Store findings

    alt High severity finding
        Scanner->>Events: Publish finding
        Events-->>Events: Trigger notification
    end

    UI->>DB: Request findings

    DB-->>UI: Current posture + history
```

---

# Stack tecnológico

## Frontend

### React + Vite

La interfaz actual está implementada como una SPA con React, Vite y TypeScript. Esta combinación mantiene el frontend ligero y permite integrarlo posteriormente con la API independiente de FastAPI.

Permitirá implementar:

- Security posture overview.
- Findings.
- Resource inventory.
- Scan history.
- Compliance status.
- Finding details.
- Evidence.
- Remediation guidance.

### TypeScript

Proporciona tipado estático y mejora la mantenibilidad del frontend.

### Tailwind CSS

Tailwind CSS se utiliza para el sistema visual. Los componentes accesibles de shadcn/ui se evaluarán durante la fase de refinamiento de UX.

---

# Backend

### Python

Será el lenguaje principal para:

- scanners,
- collectors,
- normalización,
- integración con Google Cloud,
- procesamiento de findings.

Python posee buena integración con los SDK oficiales de Google Cloud y resulta adecuado para tareas de automatización cloud.

### FastAPI

Será utilizado para construir la API principal.

La API será responsable de:

- proporcionar findings al frontend,
- consultar resultados históricos,
- iniciar determinadas operaciones,
- consultar estados de scans,
- proporcionar información de recursos.

---

# Google Cloud Integration

### Google Cloud Client Libraries

Permitirán interactuar con las APIs oficiales de GCP desde Python.

### Cloud Asset Inventory

Será utilizado como una de las principales fuentes de descubrimiento de infraestructura.

Permitirá obtener información sobre los recursos existentes dentro del proyecto auditado.

---

# Policy as Code

### Open Policy Agent

OPA actuará como motor de políticas.

La lógica de seguridad estará separada del código principal de la aplicación.

```text
Application Logic
       │
       │
       ▼
      OPA
       │
       ▼
Security Policies
```

### Rego

Las políticas serán escritas utilizando Rego.

Ejemplo conceptual:

```text
Resource configuration
        │
        ▼
Rego policy
        │
        ├── compliant
        │
        └── non-compliant
                 │
                 ▼
              Finding
```

Esto permite que las reglas sean:

- versionables,
- auditables,
- reutilizables,
- comprobables,
- independientes del scanner.

---

# Base de datos

### PostgreSQL

Almacenará:

- proyectos,
- scans,
- recursos,
- findings,
- severidades,
- estados,
- evidencia,
- histórico.

### Cloud SQL

PostgreSQL será desplegado mediante Cloud SQL para evitar administrar manualmente el servidor de base de datos.

---

# Arquitectura Event-Driven

### Pub/Sub

Pub/Sub permitirá desacoplar ciertos componentes del sistema.

Por ejemplo:

```text
Critical Finding
      │
      ▼
   Pub/Sub
      │
      ├── Email
      ├── Webhook
      └── Future integrations
```

Esto permite que el scanner no tenga que encargarse directamente de todos los sistemas de notificación.

---

# Ejecución de escaneos

### Cloud Scheduler

Será responsable de iniciar auditorías periódicas.

```text
Cloud Scheduler
      │
      ▼
Cloud Run Job
      │
      ▼
Security Scan
```

### Cloud Run Jobs

Los scanners se ejecutarán como trabajos independientes.

Esto permite:

- ejecutar bajo demanda,
- ejecutar mediante programación,
- pagar únicamente durante la ejecución,
- escalar sin administrar servidores.

---

# Infrastructure as Code

### Terraform

Toda la infraestructura principal del Mini-CSPM será definida mediante Infrastructure as Code.

Terraform administrará recursos como:

```text
Cloud Run
Cloud Run Jobs
Cloud SQL
Pub/Sub
Cloud Scheduler
IAM
Service Accounts
Artifact Registry
Secret Manager
Cloud Storage
```

Esto permite que la arquitectura sea:

- reproducible,
- versionable,
- auditable,
- automatizable.

---

# Terraform Security Lab

El repositorio incluirá también infraestructura intencionalmente vulnerable para validar el sistema.

```text
lab/
├── insecure/
└── secure/
```

Ejemplo:

```text
Terraform insecure
       │
       ▼
Create vulnerable GCP resources
       │
       ▼
Mini-CSPM Scan
       │
       ▼
Detect findings
       │
       ▼
Terraform secure
       │
       ▼
Rescan
       │
       ▼
Findings resolved
```

Esto proporcionará un **ground truth** conocido para medir la precisión del sistema.

---

# DevSecOps

El proyecto incluirá un pipeline de integración y despliegue continuo.

```mermaid
flowchart LR

    DEV["Git Push"]

    GH["GitHub Actions"]

    TEST["Tests"]

    SAST["Semgrep"]

    SECRET["Gitleaks"]

    IAC["Checkov"]

    POLICY["Conftest / OPA"]

    CONTAINER["Trivy"]

    BUILD["Docker Build"]

    REGISTRY["Artifact Registry"]

    DEPLOY["Cloud Run"]

    DEV --> GH

    GH --> TEST
    TEST --> SAST
    SAST --> SECRET
    SECRET --> IAC
    IAC --> POLICY
    POLICY --> CONTAINER
    CONTAINER --> BUILD
    BUILD --> REGISTRY
    REGISTRY --> DEPLOY
```

---

# Seguridad del pipeline

GitHub Actions no utilizará claves permanentes de Service Accounts.

La autenticación contra Google Cloud se realizará mediante:

```text
GitHub Actions
      │
     OIDC
      │
      ▼
Workload Identity Federation
      │
      ▼
Google Cloud IAM
```

Esto evita almacenar archivos JSON con credenciales de Service Accounts dentro de GitHub.

---

# Herramientas DevSecOps

### Checkov

Análisis estático de Terraform para detectar configuraciones de infraestructura inseguras.

### Conftest + OPA

Validación de políticas propias antes de desplegar infraestructura.

### Trivy

Escaneo de vulnerabilidades en imágenes de contenedor.

### Gitleaks

Detección de secretos accidentalmente añadidos al repositorio.

### Semgrep

Análisis estático de seguridad sobre el código fuente.

---

# Gestión de secretos

### Secret Manager

Los secretos utilizados por la aplicación serán almacenados mediante Google Secret Manager.

No deberán incluirse:

```text
API keys
Service Account Keys
Tokens
Passwords
Database credentials
```

directamente dentro del repositorio.

---

# Observabilidad

Mini-CSPM utilizará:

### Cloud Logging

Para centralizar:

- ejecución de scans,
- errores,
- actividad de servicios,
- eventos del backend.

### Cloud Monitoring

Para supervisar:

- errores,
- duración de scans,
- disponibilidad de servicios,
- consumo de recursos.

---

# Estructura propuesta del repositorio

```text
mini-cspm/
│
├── apps/
│   │
│   ├── dashboard/
│   │   └── React + Vite
│   │
│   └── api/
│       └── FastAPI
│
├── scanner/
│   │
│   ├── collectors/
│   │   ├── asset_inventory/
│   │   ├── storage/
│   │   ├── compute/
│   │   └── iam/
│   │
│   ├── normalization/
│   │
│   └── engine/
│
├── policies/
│   │
│   ├── storage/
│   ├── compute/
│   └── iam/
│
├── infrastructure/
│   │
│   ├── modules/
│   │   ├── iam/
│   │   ├── cloud_run/
│   │   ├── cloud_sql/
│   │   ├── pubsub/
│   │   ├── scheduler/
│   │   └── storage/
│   │
│   ├── environments/
│   │   ├── dev/
│   │   └── prod/
│   │
│   └── bootstrap/
│
├── lab/
│   │
│   ├── insecure/
│   └── secure/
│
├── security/
│   │
│   ├── conftest/
│   ├── checkov/
│   ├── trivy/
│   └── semgrep/
│
├── tests/
│
├── docs/
│   │
│   ├── architecture/
│   ├── policies/
│   └── research/
│
├── scripts/
│
├── .github/
│   └── workflows/
│
├── docker/
│
├── .gitignore
├── LICENSE
└── README.md
```

---

# Metodología

El desarrollo sigue cinco etapas principales.

## Fase 1 — Conexión y extracción

Integración con:

- Cloud Asset Inventory
- Cloud Storage
- Compute Engine
- IAM

Utilizando identidades con privilegios de solo lectura.

---

## Fase 2 — Reglas de detección

Implementación de reglas basadas en controles seleccionados de CIS Benchmark.

Inicialmente:

- buckets públicos,
- firewalls abiertos,
- IAM excesivo,
- exposición pública innecesaria,
- discos sin CMEK como control adicional sujeto a clasificación de datos.

---

## Fase 3 — Persistencia y clasificación

Los resultados serán almacenados en PostgreSQL.

Cada finding tendrá una severidad:

```text
LOW
MEDIUM
HIGH
CRITICAL
```

Además se mantendrá un histórico de cada scan.

---

## Fase 4 — Dashboard y alertas

El dashboard permitirá visualizar:

- Security Score.
- Findings activos.
- Distribución por severidad.
- Recursos afectados.
- Historial de scans.
- Evolución de la postura.
- Controles CIS.
- Recomendaciones de remediación.

Los findings relevantes podrán generar alertas mediante correo electrónico o webhook.

---

## Fase 5 — Validación

El sistema será evaluado contra proyectos de prueba con configuraciones inseguras conocidas.

Se medirán:

- True Positives.
- False Positives.
- False Negatives.
- Detection Rate.
- Scan Duration.
- Detection Time.

---

# Flujo de validación

```mermaid
flowchart LR

    TERRAFORM["Terraform"]

    LAB["Vulnerable GCP Lab"]

    SCAN["Mini-CSPM"]

    EXPECTED["Expected Findings"]

    ACTUAL["Detected Findings"]

    METRICS["Validation Metrics"]

    TERRAFORM --> LAB

    LAB --> SCAN

    LAB --> EXPECTED

    SCAN --> ACTUAL

    EXPECTED --> METRICS

    ACTUAL --> METRICS
```

---

# Laboratorio local sin consumo cloud

Cinder incluye una ruta de validación con Floci para ejecutar escenarios desechables de GCP y una prueba de humo de AWS sin consumir créditos ni exponer recursos vulnerables. El motor de reglas de Cinder usa el mismo modelo normalizado tanto con Google Cloud real como con el laboratorio local, pero la interfaz identifica explícitamente el origen emulado.

```bash
pnpm floci:start
pnpm floci:smoke
pnpm test:floci
```

Consulta la guía completa en [`docs/floci-lab.md`](docs/floci-lab.md).

---

# Principios de seguridad

La arquitectura seguirá los siguientes principios:

### Least Privilege

Cada componente tendrá únicamente los permisos necesarios.

### Read-Only Scanning

El scanner no tendrá permisos para modificar la infraestructura auditada.

### No Long-Lived Credentials

Se evitarán credenciales estáticas siempre que sea posible.

### Policy as Code

Las políticas de seguridad serán versionadas junto con el código.

### Infrastructure as Code

La infraestructura del sistema será reproducible mediante Terraform.

### Security by Default

Los componentes serán desplegados con configuraciones restrictivas de forma predeterminada.

### Separation of Duties

Scanner, backend y automatizaciones utilizarán identidades distintas.

---

# Estado del proyecto

> Actualmente existe una experiencia de producto navegable y un espacio GCP real de sólo lectura. Cloud Asset Inventory recolecta configuración e IAM, y un motor inicial ejecuta cuatro reglas con evidencia. La autenticación productiva, la persistencia, la programación periódica y el catálogo completo de políticas todavía no están implementados.

```text
[✓] Definición del problema
[✓] Objetivos del proyecto
[✓] Metodología
[✓] Stack tecnológico
[✓] Arquitectura inicial

[✓] Estructura inicial del repositorio
[ ] Terraform bootstrap
[ ] Service Accounts
[✓] Verificación backend de ADC y Cloud Asset Inventory
[✓] Integración Cloud Asset Inventory
[✓] Recolección inicial de Storage, Compute e IAM mediante Cloud Asset Inventory
[✓] Motor inicial de cuatro reglas deterministas
[✓] Laboratorio Floci desechable con escenarios vulnerable/seguro
[ ] Catálogo ampliado de políticas / OPA
[ ] Base de datos
[✓] API local de referencia (demo + evaluación GCP real)
[ ] API productiva
[✓] Landing pública y propuesta de valor del producto
[✓] Flujo de acceso local, onboarding opcional y selección de espacio
[ ] Autenticación productiva mediante OAuth/OIDC
[✓] Prototipo UI del dashboard (datos simulados)
[✓] Refinamiento UX/UI responsive y accesible
[✓] Navegación persistente, búsqueda por teclado y pruebas de integridad del escenario
[✓] Capa de datos intercambiable y contrato de integración v1
[✓] Backend local de referencia y notificaciones integradas al snapshot
[✓] Alertas locales integradas al snapshot
[ ] Alertas externas por correo o webhook
[ ] CI/CD
[ ] Security pipeline
[✓] Validation Lab inicial para el núcleo de detección
[✓] Pruebas unitarias y prueba de integración local Floci
```

---

# Roadmap

```text
Phase 01
Architecture & GCP Bootstrap
        ↓
Phase 02
Resource Discovery
        ↓
Phase 03
Security Policy Engine
        ↓
Phase 04
Findings & Persistence
        ↓
Phase 05
Dashboard & Alerting
        ↓
Phase 06
DevSecOps Pipeline
        ↓
Phase 07
Security Validation Lab
        ↓
Phase 08
Metrics & Final Evaluation
```


# Disclaimer

Este proyecto se desarrolla con fines académicos y de investigación.

Los entornos vulnerables incluidos en el repositorio deberán utilizarse únicamente dentro de proyectos de prueba controlados y nunca sobre infraestructura de producción.
