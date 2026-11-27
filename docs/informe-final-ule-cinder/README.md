# Informe final LaTeX de Cinder-CSPM

Esta carpeta adapta Cinder-CSPM a la estructura de la plantilla institucional
`14 Plantilla informe final LaTeX` sin modificar los originales. Conserva exactamente la
estructura principal de la plantilla: portada, índice, introducción, marco teórico,
metodología, resultados, conclusiones, referencias y un único Apéndice A. Los diagramas,
la matriz de trazabilidad y los fragmentos de la implementación real se integran dentro de
esas secciones.

## Estructura

- `main_protocolo.tex`: configuración y orden del informe.
- `introduccion.tex`: antecedentes, problema, objetivos, hipótesis y justificación.
- `marco_teorico.tex`: marco teórico, conceptual y referencial.
- `metodologia.tex`: procedimiento técnico narrativo y reproducible.
- `resultados.tex`: pruebas y evidencia comprobada al 27 de noviembre de 2026.
- `conclusiones.tex`: interpretación, limitaciones y trabajo posterior.
- `apendiceA.tex`: inicio del Apéndice A con comandos, rutas y contrato de hallazgos.
- `apendiceCodigo.tex`: continuación del Apéndice A con código y esquema de persistencia.
- `diagramas-lucidchart.md`: diagramas Mermaid editables para importación o reconstrucción.
- `bibliografia.bib`: referencias en formato BibLaTeX.

## Compilación

```bash
pdflatex main_protocolo.tex
biber main_protocolo
pdflatex main_protocolo.tex
pdflatex main_protocolo.tex
```

La marca de agua institucional fue adaptada a `Cinder`. Para generar una versión sin marca,
comente `\usepackage{draftwatermark}` y las dos líneas `\SetWatermark...` en
`main_protocolo.tex`.

Los resultados se limitaron a evidencia existente del laboratorio local Floci. Si se
ejecuta una muestra mayor en GCP, deben actualizarse la matriz de resultados y las
conclusiones antes de una nueva entrega.
