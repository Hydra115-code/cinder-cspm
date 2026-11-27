# Validación del núcleo y de la interfaz

Fecha de ejecución: 27 de noviembre de 2026.

## Matriz determinista

La matriz se ejecutó cinco veces contra dos escenarios locales reconstruidos desde cero en Floci GCP. Cada repetición evaluó las cuatro reglas habilitadas por defecto en un escenario vulnerable y otro seguro. No se crearon ni consultaron recursos facturables de Google Cloud.

| Métrica | Resultado |
|---|---:|
| Verdaderos positivos (VP) | 20 |
| Falsos positivos (FP) | 0 |
| Falsos negativos (FN) | 0 |
| Verdaderos negativos (VN) | 20 |
| Precisión | 1.00 |
| Sensibilidad | 1.00 |
| Especificidad | 1.00 |
| F1 | 1.00 |
| Exactitud | 1.00 |

Los tiempos corresponden únicamente a recolección y detección dentro del laboratorio local; no representan latencia de las API reales de Google Cloud.

| Operación | Mínimo | Promedio | Mediana | Máximo |
|---|---:|---:|---:|---:|
| Recolección | 5.040 ms | 8.944 ms | 6.425 ms | 32.425 ms |
| Detección | 0.050 ms | 0.216 ms | 0.140 ms | 0.982 ms |
| Total | 5.155 ms | 9.163 ms | 6.624 ms | 33.408 ms |

Evidencia generada:

- `output/validation/detection-matrix-20261127T044822Z.json`
- `output/validation/detection-matrix-20261127T044822Z.csv`
- `output/validation/detection-matrix-latest.json`
- `output/validation/detection-matrix-latest.csv`

La matriz se puede repetir con `pnpm validate:matrix`.

## Flujo funcional

La prueba HTTP en memoria comprobó los siguientes pasos:

1. Dashboard sin evaluación previa: HTTP 404 `snapshot_not_found`.
2. Verificación del conector y proyecto seleccionado.
3. Ejecución manual de un escaneo.
4. Persistencia del snapshot en memoria.
5. Recuperación del dashboard y del historial.
6. Rechazo de un proyecto no autorizado: HTTP 403.
7. Rechazo de un escaneo concurrente: HTTP 409.

El comando reproducible es `pnpm test:system`.

## Revisión responsive

Se recorrieron landing, onboarding, selección de espacio, dashboard, hallazgos y simulación de escaneo. También se activaron los estados de carga, postura limpia y error IAM disponibles sólo en desarrollo.

| Resolución | Landing | Dashboard | Desbordamiento horizontal |
|---|---|---|---|
| 1920 × 1080 | Correcta | Correcto | No |
| 1366 × 768 | Correcta | Correcto | No |
| 1024 × 768 | Correcta | Correcto | No |
| 768 × 1024 | Correcta | Correcto | No |
| 390 × 844 | Correcta | Correcto | No |

No se registraron errores en la consola durante el recorrido. La validación visual comprueba composición y comportamiento responsive, pero no sustituye pruebas de accesibilidad con tecnologías de asistencia ni mediciones sobre dispositivos físicos.
