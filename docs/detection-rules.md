# Catálogo de reglas de detección

El catálogo determinista se encuentra en `server/detection/ruleCatalog.ts`. Cada regla
declara un ID estable, versión semántica, severidad, servicio, tipos de activo, campos de
evidencia, control asociado y referencia. La lógica de evaluación permanece en
`server/detection/engine.ts`.

## Reglas disponibles

| ID | Versión | Servicio | Condición |
|---|---:|---|---|
| `GCP-STORAGE-002` | 1.0.0 | Cloud Storage | Principales públicos en IAM del bucket. |
| `GCP-FIREWALL-001` | 1.0.0 | Compute Engine | SSH o RDP desde un rango público. |
| `GCP-FIREWALL-002` | 0.1.0 | Compute Engine | Puertos comunes de bases de datos desde un rango público; experimental. |
| `GCP-IAM-009` | 1.0.0 | IAM | Cuenta de servicio con Owner o Editor. |
| `GCP-DISK-004` | 1.0.0 | Compute Engine | Disco sin CMEK; control condicionado. |

## Selección de reglas

Sin configuración se ejecutan todas las reglas habilitadas por defecto. Para ejecutar sólo
un subconjunto:

```env
CINDER_ENABLED_RULES=GCP-STORAGE-002,GCP-FIREWALL-001
```

Para excluir reglas específicas:

```env
CINDER_DISABLED_RULES=GCP-DISK-004
```

Las listas pueden combinarse: primero se aplica la lista habilitada y después las
exclusiones. Un ID desconocido produce un error de configuración; nunca se ignora de forma
silenciosa.

`GCP-FIREWALL-002` permanece deshabilitada por defecto para no modificar la línea base
experimental de cuatro controles. Puede habilitarse explícitamente después de ampliar la
matriz de validación.

## Consulta mediante API

```http
GET /api/v1/detection/rules
```

La respuesta incluye los metadatos y el estado efectivo `enabled` de cada regla. No incluye
credenciales, variables de entorno ni datos de los recursos auditados.

## Criterios para añadir una regla

1. Asignar un ID estable y una versión semántica.
2. Declarar tipos de activo y campos mínimos de evidencia.
3. Implementar una evaluación determinista que no modifique recursos.
4. Crear casos vulnerable y seguro.
5. Comprobar que la regla deshabilitada no produzca hallazgos ni controles aparentes.
6. Documentar la fuente y las limitaciones del control.
