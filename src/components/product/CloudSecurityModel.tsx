import React from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Boxes, Cloud, Database, Server, ShieldCheck, X, type LucideIcon } from 'lucide-react';

type ModuleId = 'cloud' | 'database' | 'kubernetes' | 'servers' | 'security';

interface InteractiveModule {
  id: ModuleId;
  object: THREE.Object3D;
  origin: THREE.Vector3;
  phase: number;
}

const moduleCopy: Record<ModuleId, { label: string; icon: LucideIcon; description: string }> = {
  cloud: {
    label: 'Inventario cloud',
    icon: Cloud,
    description: 'Cinder descubre los recursos del proyecto y mantiene una vista unificada de la superficie que debe protegerse.',
  },
  database: {
    label: 'Protección de datos',
    icon: Database,
    description: 'Cinder revisa exposición, controles de cifrado y permisos que pueden poner información sensible en riesgo.',
  },
  kubernetes: {
    label: 'Kubernetes',
    icon: Boxes,
    description: 'Cinder incorpora la configuración de los clústeres para detectar cargas expuestas y controles pendientes.',
  },
  servers: {
    label: 'Cómputo y red',
    icon: Server,
    description: 'Cinder analiza máquinas virtuales y reglas de red para encontrar accesos abiertos o configuraciones permisivas.',
  },
  security: {
    label: 'Núcleo Cinder',
    icon: ShieldCheck,
    description: 'Cinder conecta el inventario con controles de seguridad, prioriza los hallazgos y conserva su evidencia.',
  },
};

const moduleOrder: ModuleId[] = ['cloud', 'database', 'kubernetes', 'servers', 'security'];

interface CloudSecurityModelProps {
  variant?: 'interactive' | 'core';
}

export const CloudSecurityModel: React.FC<CloudSecurityModelProps> = ({ variant = 'interactive' }) => {
  const coreOnly = variant === 'core';
  const mountRef = React.useRef<HTMLDivElement>(null);
  const cardRef = React.useRef<HTMLElement>(null);
  const connectorRef = React.useRef<SVGPathElement>(null);
  const connectorOriginRef = React.useRef<HTMLSpanElement>(null);
  const selectedRef = React.useRef<ModuleId | null>(null);
  const selectedVisualRef = React.useRef<THREE.Object3D | null>(null);
  const [selected, setSelected] = React.useState<ModuleId | null>(null);
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'error'>('loading');

  const selectModule = React.useCallback((id: ModuleId | null) => {
    const next = selectedRef.current === id ? null : id;
    selectedRef.current = next;
    setSelected(next);
  }, []);

  React.useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let frameId = 0;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.domElement.setAttribute('aria-label', coreOnly ? 'Nube protegida por Cinder' : 'Modelo interactivo de la arquitectura de seguridad de Cinder');
    renderer.domElement.setAttribute('role', 'img');
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xf4f7ff, 0x050505, 1.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
    keyLight.position.set(-3.5, 6, 7);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x7aa2ff, 1.15);
    rimLight.position.set(5, 2, -4);
    scene.add(rimLight);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const startedAt = performance.now();
    let previousFrame = startedAt;
    const modules: InteractiveModule[] = [];
    const materialBases = new Map<THREE.MeshStandardMaterial, { emissive: THREE.Color; intensity: number }>();
    const brandAccent = new THREE.Color(0x60a5fa);
    const selectionLight = new THREE.PointLight(0x60a5fa, 0, 3.6, 1.7);
    scene.add(selectionLight);
    let model: THREE.Object3D | null = null;

    const resolveModule = (object: THREE.Object3D): ModuleId | null => {
      let current: THREE.Object3D | null = object;
      while (current && current !== model) {
        const id = current.userData.interaction_id as ModuleId | undefined;
        if (id && moduleOrder.includes(id)) return id;
        current = current.parent;
      }
      return null;
    };

    const pointerModule = (event: PointerEvent): { id: ModuleId; object: THREE.Object3D } | null => {
      if (!model) return null;
      const bounds = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObject(model, true).find(({ object }) => resolveModule(object));
      const id = hit ? resolveModule(hit.object) : null;
      return hit && id ? { id, object: hit.object } : null;
    };

    const handlePointerMove = (event: PointerEvent) => {
      const hit = pointerModule(event);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'default';
    };

    const handlePointerLeave = () => {
      renderer.domElement.style.cursor = 'default';
    };

    const handleClick = (event: PointerEvent) => {
      const hit = pointerModule(event);
      selectedVisualRef.current = hit && selectedRef.current !== hit.id ? hit.object : null;
      selectModule(hit?.id ?? null);
    };

    if (!coreOnly) {
      renderer.domElement.addEventListener('pointermove', handlePointerMove);
      renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.addEventListener('pointerup', handleClick);
    }

    const resize = () => {
      const { width, height } = mount.getBoundingClientRect();
      if (!width || !height) return;
      // Keep the canvas' CSS size equal to its container. Passing `false` here
      // leaves the backing-store dimensions as the canvas' rendered size, so
      // the device-pixel ratio makes it overflow its responsive column.
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      const verticalFov = THREE.MathUtils.degToRad(camera.fov);
      const modelWidth = coreOnly ? 4.15 : 5;
      const modelHeight = coreOnly ? 2.6 : 3;
      const widthDistance = modelWidth / (2 * Math.tan(verticalFov / 2) * camera.aspect);
      const heightDistance = modelHeight / (2 * Math.tan(verticalFov / 2));
      camera.position.set(0, 1.58, Math.max(widthDistance, heightDistance) * 1.12);
      camera.lookAt(0, 1.48, 0);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    resize();

    const asset = window.matchMedia('(max-width: 767px)').matches
      ? '/models/cloud-security-mobile.glb'
      : '/models/cloud-security.glb';

    const loader = new GLTFLoader();
    loader.load(
      asset,
      (gltf) => {
        if (disposed) return;
        model = gltf.scene;
        const pedestal = model.getObjectByName('Pedestal');
        if (pedestal) pedestal.visible = false;
        model.traverse((object) => {
          const mesh = object as THREE.Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const clonedMaterials = materials.map((material) => {
            const clone = material.clone();
            if (clone instanceof THREE.MeshStandardMaterial) {
              materialBases.set(clone, {
                emissive: clone.emissive.clone(),
                intensity: clone.emissiveIntensity,
              });
            }
            return clone;
          });
          mesh.material = Array.isArray(mesh.material) ? clonedMaterials : clonedMaterials[0];
        });
        model.traverse((object) => {
          const id = object.userData.interaction_id as ModuleId | undefined;
          if (id && moduleOrder.includes(id)) {
            if (coreOnly && id !== 'security') object.visible = false;
            modules.push({
              id,
              object,
              origin: object.position.clone(),
              phase: moduleOrder.indexOf(id) * 1.35,
            });
          }
        });
        scene.add(model);
        setStatus('ready');
      },
      undefined,
      () => {
        if (!disposed) setStatus('error');
      },
    );

    const render = (timestamp = performance.now()) => {
      const delta = Math.min((timestamp - previousFrame) / 1000, 0.05);
      const elapsed = (timestamp - startedAt) / 1000;
      previousFrame = timestamp;
      const smoothing = prefersReducedMotion ? 1 : 1 - Math.exp(-delta * 7.5);
      const selectedBounds = new THREE.Box3();
      let hasSelectedBounds = false;

      modules.forEach(({ id, object, origin, phase }) => {
        const isSelected = selectedRef.current === id;
        const isFloatingModule = id !== 'security';
        const coreShieldPulse = coreOnly && id === 'security' && !prefersReducedMotion
          ? Math.sin(elapsed * 1.2)
          : 0;
        const float = coreOnly && id === 'security'
          ? coreShieldPulse * 0.025
          : prefersReducedMotion || !isFloatingModule
            ? 0
            : Math.sin(elapsed * 0.92 + phase) * (isSelected ? 0.014 : 0.04);
        object.position.x = THREE.MathUtils.lerp(object.position.x, origin.x, smoothing);
        object.position.y = THREE.MathUtils.lerp(object.position.y, origin.y + float, smoothing);
        object.position.z = THREE.MathUtils.lerp(
          object.position.z,
          origin.z + (isSelected ? 0.72 : 0) + (coreOnly && id === 'security' ? coreShieldPulse * 0.018 : 0),
          smoothing,
        );
        const targetScale = coreOnly && id === 'security'
          ? 1 + coreShieldPulse * 0.012
          : isSelected
            ? 1.08
            : 1;
        object.scale.setScalar(THREE.MathUtils.lerp(object.scale.x, targetScale, smoothing));
        object.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((material) => {
            if (!(material instanceof THREE.MeshStandardMaterial)) return;
            const base = materialBases.get(material);
            if (!base) return;
            const targetEmissive = base.emissive.clone().lerp(brandAccent, isSelected ? 0.62 : 0);
            material.emissive.lerp(targetEmissive, smoothing);
            material.emissiveIntensity = THREE.MathUtils.lerp(
              material.emissiveIntensity,
              isSelected ? Math.max(base.intensity, 0.88) : base.intensity,
              smoothing,
            );
          });
        });
      });

      modules.forEach(({ id, object }) => {
        if (selectedRef.current !== id) return;
        selectedBounds.union(new THREE.Box3().setFromObject(object));
        hasSelectedBounds = true;
      });

      if (hasSelectedBounds) {
        const visualObject = selectedVisualRef.current;
        if (visualObject && resolveModule(visualObject) === selectedRef.current) {
          selectedBounds.copy(new THREE.Box3().setFromObject(visualObject));
        }
        const center = selectedBounds.getCenter(new THREE.Vector3());
        selectionLight.position.copy(center);
        selectionLight.position.z += 0.9;
        selectionLight.intensity = THREE.MathUtils.lerp(selectionLight.intensity, 2.1, smoothing);

        const width = mount.clientWidth;
        const height = mount.clientHeight;
        const projectedCorners = [
          [selectedBounds.min.x, selectedBounds.min.y, selectedBounds.min.z],
          [selectedBounds.min.x, selectedBounds.min.y, selectedBounds.max.z],
          [selectedBounds.min.x, selectedBounds.max.y, selectedBounds.min.z],
          [selectedBounds.min.x, selectedBounds.max.y, selectedBounds.max.z],
          [selectedBounds.max.x, selectedBounds.min.y, selectedBounds.min.z],
          [selectedBounds.max.x, selectedBounds.min.y, selectedBounds.max.z],
          [selectedBounds.max.x, selectedBounds.max.y, selectedBounds.min.z],
          [selectedBounds.max.x, selectedBounds.max.y, selectedBounds.max.z],
        ].map(([x, y, z]) => new THREE.Vector3(x, y, z).project(camera));
        const screenMinX = Math.min(...projectedCorners.map((point) => (point.x * 0.5 + 0.5) * width));
        const screenMaxX = Math.max(...projectedCorners.map((point) => (point.x * 0.5 + 0.5) * width));
        const screenMinY = Math.min(...projectedCorners.map((point) => (-point.y * 0.5 + 0.5) * height));
        const screenMaxY = Math.max(...projectedCorners.map((point) => (-point.y * 0.5 + 0.5) * height));
        const cardBelowModule = selectedRef.current === 'servers' || selectedRef.current === 'kubernetes' || selectedRef.current === 'security';
        const anchorX = (screenMinX + screenMaxX) / 2;
        const anchorY = cardBelowModule ? screenMaxY : screenMinY;
        const card = cardRef.current;
        const connector = connectorRef.current;
        const originDot = connectorOriginRef.current;
        if (card && connector && originDot) {
          const cardWidth = card.offsetWidth;
          const cardLeft = card.offsetLeft;
          const cardTop = card.offsetTop;
          const targetX = THREE.MathUtils.clamp(anchorX, cardLeft + 28, cardLeft + cardWidth - 28);
          const targetY = cardBelowModule ? cardTop : cardTop + card.offsetHeight;
          const bendY = cardBelowModule
            ? anchorY + Math.max(12, (targetY - anchorY) * 0.55)
            : anchorY - Math.max(12, (anchorY - targetY) * 0.55);
          connector.setAttribute('d', `M ${anchorX} ${anchorY} C ${anchorX} ${bendY}, ${targetX} ${bendY}, ${targetX} ${targetY}`);
          originDot.style.left = `${anchorX}px`;
          originDot.style.top = `${anchorY}px`;
        }
      } else {
        selectionLight.intensity = THREE.MathUtils.lerp(selectionLight.intensity, 0, smoothing);
      }

      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(render);
    };
    render();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      if (!coreOnly) {
        renderer.domElement.removeEventListener('pointermove', handlePointerMove);
        renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
        renderer.domElement.removeEventListener('pointerup', handleClick);
      }
      if (model) {
        model.traverse((object) => {
          const mesh = object as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose());
          else mesh.material?.dispose();
        });
      }
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [coreOnly, selectModule]);

  const activeCopy = selected ? moduleCopy[selected] : null;
  const ActiveIcon = activeCopy?.icon;
  const cardPlacement = selected === 'cloud'
    ? 'right-5 top-1'
    : selected === 'database'
      ? 'left-5 top-1'
      : selected === 'servers'
        ? 'bottom-3 right-5'
        : selected === 'kubernetes'
          ? 'bottom-3 left-5'
          : 'bottom-3 left-1/2 -translate-x-1/2';

  return (
    <div className={coreOnly ? 'relative h-full min-h-[220px] w-full' : 'relative h-[390px] w-full sm:h-[470px] lg:h-[560px]'}>
      {!coreOnly && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-[8%] inset-y-[6%] blur-2xl"
          style={{
            background: 'radial-gradient(ellipse at 50% 48%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.055) 34%, rgba(255,255,255,0) 70%)',
          }}
        />
      )}
      <div ref={mountRef} className="absolute inset-0 z-0 touch-manipulation" />

      {status === 'loading' && (
        <span className="sr-only">Cargando modelo de seguridad</span>
      )}
      {status === 'error' && (
        <div className="absolute inset-0 grid place-items-center px-8 text-center text-xs leading-5 text-neutral-600">
          No fue posible cargar la vista 3D en este dispositivo.
        </div>
      )}

      {!coreOnly && activeCopy && (
        <>
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible">
            <path ref={connectorRef} fill="none" stroke="rgb(96 165 250 / 0.72)" strokeWidth="1.25" strokeLinecap="round" />
          </svg>
          <span ref={connectorOriginRef} aria-hidden="true" className="pointer-events-none absolute z-30 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-blue-50 bg-sky-400 shadow-[0_0_14px_rgba(96,165,250,.9)]" />
          <aside ref={cardRef} className={`model-module-card absolute z-30 w-[calc(100%-2.5rem)] max-w-[19rem] rounded-2xl p-4 ${cardPlacement}`} aria-label={`Información sobre ${activeCopy.label}`}>
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-sky-400/25 bg-sky-400/10 text-sky-300">
                {ActiveIcon && <ActiveIcon className="h-4 w-4" />}
              </span>
              <h3 className="min-w-0 flex-1 text-sm font-semibold text-white">{activeCopy.label}</h3>
            <button
              type="button"
              onClick={() => selectModule(null)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-neutral-400 transition-colors hover:bg-white/5 hover:text-white"
              aria-label={`Cerrar información sobre ${activeCopy.label}`}
            >
                <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-neutral-400">{activeCopy.description}</p>
          </aside>
        </>
      )}

      {!coreOnly && (
        <div className="sr-only" aria-live="polite">
          {activeCopy ? `${activeCopy.label}: ${activeCopy.description}` : 'Ningún módulo seleccionado'}
        </div>
      )}

      {!coreOnly && (
        <div className="sr-only" aria-label="Controles del modelo">
          {moduleOrder.map((id) => (
            <button key={id} type="button" onClick={() => selectModule(id)}>
              {selected === id ? `Alejar ${moduleCopy[id].label}` : `Acercar ${moduleCopy[id].label}`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
