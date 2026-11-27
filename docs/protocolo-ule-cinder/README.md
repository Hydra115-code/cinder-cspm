# Protocolo ULE de Cinder-CSPM

La carpeta adapta el contenido técnico actual de Cinder-CSPM a la plantilla ubicada en
`/home/erk/Documentos/latex-ule`. Cada apartado está separado para que pueda corregirse sin
modificar todo el documento.

Antes de compilar, copia `encabezadoportada.png` y `LOGO-PRINCIPAL.png` a una carpeta
`imagenes/` junto a `main_protocolo.tex`.

Compilación recomendada:

```bash
pdflatex main_protocolo.tex
biber main_protocolo
pdflatex main_protocolo.tex
pdflatex main_protocolo.tex
```

El archivo `cronograma.tex` refleja el estado del proyecto al 23 de octubre de 2026. Las
fechas y resultados observados deben actualizarse después de la validación experimental.
