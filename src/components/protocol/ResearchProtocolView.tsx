import React from 'react';
import { useCSPM } from '../../context/CSPMContext';
import { 
  GraduationCap, 
  Target, 
  Lightbulb, 
  ShieldCheck, 
  Award,
  ChevronRight
} from 'lucide-react';

export const ResearchProtocolView: React.FC = () => {
  const { researchProtocol, setActiveSection } = useCSPM();

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1400px] mx-auto bg-black text-neutral-200">
      {/* Header Banner */}
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-6 shadow-xs relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-neutral-400 font-mono text-xs uppercase tracking-wider">
              <GraduationCap className="w-4 h-4 text-white" />
              <span>{researchProtocol.institution}</span>
            </div>
            <h1 className="text-xl font-bold text-white">
              {researchProtocol.projectTitle}
            </h1>
            <p className="text-xs text-neutral-400 font-mono">
              {researchProtocol.department} · {researchProtocol.subject} · {researchProtocol.documentType}
            </p>
          </div>

          <div className="bg-neutral-950 border border-neutral-800 p-3 rounded-lg text-right text-xs">
            <div className="text-[10px] uppercase font-mono text-neutral-500">Autor / Estudiante</div>
            <div className="text-white font-medium">{researchProtocol.author}</div>
            <div className="text-neutral-400 font-mono text-[11px]">Matrícula: {researchProtocol.studentId}</div>
            <div className="text-[10px] text-neutral-500 mt-1">{researchProtocol.location} · {researchProtocol.date}</div>
          </div>
        </div>
      </div>

      {/* Main Grid: Hypothesis & Problem Statement */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Hipótesis */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Lightbulb className="w-4 h-4 text-neutral-300" />
            <span>Hipótesis del Proyecto</span>
          </div>
          <blockquote className="p-3 rounded-lg bg-neutral-950 border-l-2 border-neutral-400 text-neutral-300 text-xs italic leading-relaxed">
            "{researchProtocol.hypothesis}"
          </blockquote>
          <div className="text-[11px] text-neutral-500 font-mono">
            Enfoque mixto: cuantitativo (métricas estandarizadas como tasa de verdaderos positivos/falsos positivos) y cualitativo (utilidad del panel de control).
          </div>
        </div>

        {/* Modelo de Responsabilidad Compartida */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Modelo de Responsabilidad Compartida</span>
          </div>
          <p className="text-neutral-300 text-xs leading-relaxed">
            El proveedor cloud (GCP) es responsable de la seguridad <em>de la nube</em> (infraestructura física, red troncal, virtualización), mientras que el cliente es responsable de la seguridad <em>en la nube</em> (configuraciones de IAM, permisos de buckets, reglas de firewall y cifrado).
          </p>
          <div className="p-2.5 rounded-lg bg-neutral-950 border border-neutral-800 text-[11px] text-neutral-400 font-mono">
            Unit 42 (Palo Alto Networks): Prácticamente el 100% de identidades en nube poseen permisos excesivos no utilizados (D'Antoni et al., 2024).
          </div>
        </div>
      </div>

      {/* Metodología Técnica en 5 Pasos Secuenciales */}
      <div className="bg-[#0a0a0a] border border-neutral-800 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-neutral-400" />
            Metodología Propuesta (5 Fases del Protocolo)
          </h2>
          <span className="text-[11px] font-mono text-neutral-400">
            Agosto – Diciembre 2026
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {/* Paso 1 */}
          <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800 space-y-1.5">
            <div className="text-[10px] font-mono font-bold text-white">PASO 1</div>
            <div className="font-medium text-neutral-200">Conexión con APIs</div>
            <p className="text-[11px] text-neutral-400 leading-snug">
              Cuenta de servicio solo lectura (<code className="text-neutral-300 font-mono">roles/viewer</code>, <code className="text-neutral-300 font-mono">iam.securityReviewer</code>) sobre Cloud Asset Inventory, Storage, Compute e IAM.
            </p>
          </div>

          {/* Paso 2 */}
          <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800 space-y-1.5">
            <div className="text-[10px] font-mono font-bold text-white">PASO 2</div>
            <div className="font-medium text-neutral-200">Motor de Reglas CIS</div>
            <p className="text-[11px] text-neutral-400 leading-snug">
              Reglas programáticas verificables: firewalls 0.0.0.0/0, buckets allUsers, roles primitivos y discos sin CMEK.
            </p>
          </div>

          {/* Paso 3 */}
          <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800 space-y-1.5">
            <div className="text-[10px] font-mono font-bold text-white">PASO 3</div>
            <div className="font-medium text-neutral-200">Persistencia y Severidad</div>
            <p className="text-[11px] text-neutral-400 leading-snug">
              Almacenamiento del historial de escaneos, clasificación por severidad (Crítico, Alto, Medio, Bajo) y análisis de tendencias temporales.
            </p>
          </div>

          {/* Paso 4 */}
          <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800 space-y-1.5">
            <div className="text-[10px] font-mono font-bold text-white">PASO 4</div>
            <div className="font-medium text-neutral-200">Panel & Alertamiento</div>
            <p className="text-[11px] text-neutral-400 leading-snug">
              Dashboard interactivo, visualización de métricas de postura, recipes de remediación (gcloud/Terraform) y webhooks.
            </p>
          </div>

          {/* Paso 5 */}
          <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800 space-y-1.5">
            <div className="text-[10px] font-mono font-bold text-white">PASO 5</div>
            <div className="font-medium text-neutral-200">Validación Experimental</div>
            <p className="text-[11px] text-neutral-400 leading-snug">
              Entorno de prueba controlado con ground truth documentado para medir precisión de detección y tiempo de respuesta.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Bridge: Jump to Dashboard */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-[#0a0a0a] border border-neutral-800 text-xs">
        <div className="flex items-center gap-2 text-neutral-300">
          <Award className="w-4 h-4 text-white" />
          <span>
            La interfaz implementada en esta app refleja el Dashboard correspondiente al <strong>Paso 4 y Paso 2</strong> del protocolo.
          </span>
        </div>
        <button
          onClick={() => setActiveSection('overview')}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-white hover:bg-neutral-200 text-black font-medium transition-colors active:scale-98"
        >
          <span>Ir al Panel de Control</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
