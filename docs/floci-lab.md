# Laboratorio local con Floci

Este laboratorio permite probar el núcleo de detección de Cinder sin crear recursos en AWS o Google Cloud, consumir créditos ni publicar configuraciones vulnerables en Internet.

## Qué está integrado

- Floci AWS en `http://127.0.0.1:4566` para una prueba de humo local de S3.
- Floci GCP en `http://127.0.0.1:4588` para Storage, Compute, IAM y Resource Manager.
- Un conector backend que normaliza esas APIs al mismo contrato usado por el motor de reglas de GCP.
- Dos escenarios desechables: `vulnerable` (4 hallazgos esperados) y `safe` (0 hallazgos esperados).

Cinder no usa el emulador como sustituto de una validación final en GCP. Floci valida lógica, normalización y recorridos de UI; no reproduce todos los permisos, errores, cuotas ni comportamientos de la nube real.

## Requisitos

- Podman o Docker compatible con la API de Docker.
- Floci CLI disponible en `~/.local/bin/floci` o en la ruta indicada por `FLOCI_BIN`.
- `curl`, Node.js y pnpm.

En Fedora con Podman rootless:

```bash
systemctl --user enable --now podman.socket
```

El repositorio incluye `scripts/bin/docker`, un adaptador mínimo que delega en Podman porque la CLI de Floci busca un ejecutable llamado `docker` incluso cuando usa el socket de Podman.

## Inicio rápido

```bash
pnpm floci:start
pnpm floci:status
pnpm floci:smoke
```

Ejecuta la validación completa de ambos escenarios:

```bash
pnpm test:floci
```

El comando reinicia el contenedor de GCP entre escenarios. Todo el estado es efímero.

## Usar Cinder contra Floci

Terminal 1:

```bash
pnpm floci:scenario:vulnerable
pnpm api:floci
```

Terminal 2:

```bash
VITE_DATA_SOURCE=api pnpm dev
```

Abre el espacio conectado desde la interfaz. Cinder debe etiquetarlo como `FLOCI · laboratorio local`, nunca como evidencia de GCP real.

Para probar el resultado sin hallazgos:

```bash
pnpm floci:scenario:safe
```

Después ejecuta nuevamente la evaluación desde la interfaz. También puedes copiar `.env.floci.example` a `.env.local` si prefieres iniciar los procesos con variables persistentes en tu máquina.

## Hallazgos del escenario vulnerable

| Regla | Configuración local |
| --- | --- |
| `GCP-STORAGE-002` | Bucket con `allUsers` |
| `GCP-FIREWALL-001` | SSH/RDP desde `0.0.0.0/0` |
| `GCP-IAM-009` | Cuenta de servicio con `roles/editor` |
| `GCP-DISK-004` | Disco sin CMEK |

## Comandos útiles

```bash
pnpm floci:scenario:vulnerable
pnpm floci:scenario:safe
pnpm floci:smoke
pnpm floci:status
pnpm floci:stop
```

## Decisiones y límites

- El endpoint de Floci está restringido en código a `localhost` o `127.0.0.1` para reducir el riesgo de enviar pruebas a un host remoto por error.
- No se montan credenciales de AWS ni GCP dentro de los contenedores.
- El estado no se persiste: reiniciar o cambiar de escenario elimina los recursos locales anteriores.
- Cloud Asset Inventory no está emulado. El conector consulta directamente las APIs locales soportadas y produce el mismo modelo normalizado.
- Se usa `floci-gcp:nightly` porque la versión estable `0.9.0` probada no exponía Compute Engine. Antes de actualizar la imagen, ejecuta `pnpm test:floci`.
- La integración AWS actual es una prueba de humo; el motor de políticas de Cinder sigue enfocado en GCP.

Proyectos oficiales: [Floci CLI](https://github.com/floci-io/floci-cli), [Floci AWS](https://github.com/floci-io/floci) y [Floci GCP](https://github.com/floci-io/floci-gcp).
