/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CSPMProvider, useCSPM } from './context/CSPMContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopNav } from './components/layout/TopNav';
import { CommandPalette } from './components/common/CommandPalette';
import { Toast } from './components/common/Toast';
import { ViewTransition } from './components/common/ViewTransition';
import { Check, AlertCircle } from 'lucide-react';
import { LandingPage } from './components/product/LandingPage';
import { LoginPage } from './components/product/LoginPage';
import { OnboardingPage } from './components/product/OnboardingPage';
import { ConnectionSetupPage } from './components/product/ConnectionSetupPage';
import { LiveWorkspaceOverview } from './components/overview/LiveWorkspaceOverview';
import { LiveScanSummary } from './components/scans/LiveScanSummary';
import { parseProductRoute, productHash, type ProductRoute } from './services/productRoute';

interface ErrorBoundaryState {
  hasError: boolean;
}

class DashboardErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-neutral-100 grid place-items-center p-6">
          <div className="w-full max-w-md rounded-xl border border-neutral-800 bg-[#0a0a0a] p-6 text-center space-y-4">
            <AlertCircle className="mx-auto h-6 w-6 text-red-400" />
            <div>
              <h1 className="text-base font-semibold">No fue posible mostrar esta sección</h1>
              <p className="mt-1 text-xs text-neutral-400">La aplicación encontró un error de interfaz. Puedes recargar sin afectar datos externos.</p>
            </div>
            <button onClick={() => window.location.reload()} className="rounded-md bg-white px-4 py-2 text-xs font-medium text-black hover:bg-neutral-200">
              Recargar interfaz
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const PostureOverview = React.lazy(() => import('./components/overview/PostureOverview').then((module) => ({ default: module.PostureOverview })));
const SecurityFindingsView = React.lazy(() => import('./components/findings/SecurityFindingsView').then((module) => ({ default: module.SecurityFindingsView })));
const ScansAndAuditsView = React.lazy(() => import('./components/scans/ScansAndAuditsView').then((module) => ({ default: module.ScansAndAuditsView })));
const CloudResourcesView = React.lazy(() => import('./components/resources/CloudResourcesView').then((module) => ({ default: module.CloudResourcesView })));
const ComplianceView = React.lazy(() => import('./components/compliance/ComplianceView').then((module) => ({ default: module.ComplianceView })));
const ResearchProtocolView = React.lazy(() => import('./components/protocol/ResearchProtocolView').then((module) => ({ default: module.ResearchProtocolView })));

const PageFallback: React.FC = () => (
  <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto animate-pulse" aria-label="Cargando sección">
    <div className="h-8 bg-neutral-900 rounded-lg w-2/3 sm:w-1/3 border border-neutral-800" />
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="h-32 bg-neutral-900 rounded-xl border border-neutral-800" />
      <div className="h-32 bg-neutral-900 rounded-xl border border-neutral-800" />
    </div>
    <div className="h-64 bg-neutral-900 rounded-xl border border-neutral-800" />
  </div>
);

const DashboardContent: React.FC = () => {
  const {
    activeSection,
    simulationMode,
    dataSourceStatus,
    dataSourceError,
    dataSourceKind,
    workspaceMode,
    reloadDataSource,
  } = useCSPM();

  if (dataSourceStatus === 'loading') return <PageFallback />;

  if (dataSourceStatus === 'error') {
    return (
      <div className="p-4 sm:p-6 max-w-[1600px] mx-auto">
        <div className="mx-auto mt-12 max-w-lg rounded-xl border border-red-900/50 bg-[#0a0a0a] p-6 text-center space-y-4">
          <AlertCircle className="mx-auto h-6 w-6 text-red-400" />
          <div>
            <h2 className="text-base font-semibold text-white">No se pudo cargar la fuente de datos</h2>
            <p className="mt-1 text-xs leading-relaxed text-neutral-400">{dataSourceError}</p>
            <p className="mt-2 text-[10px] font-mono uppercase text-neutral-500">Fuente configurada: {dataSourceKind}</p>
          </div>
          <button onClick={reloadDataSource} className="rounded-md bg-white px-4 py-2 text-xs font-medium text-black hover:bg-neutral-200">
            Reintentar carga
          </button>
        </div>
      </div>
    );
  }

  if (workspaceMode === 'demo' && simulationMode === 'skeleton') {
    return (
      <ViewTransition transitionKey="skeleton">
        <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto animate-pulse">
          <div className="h-10 bg-neutral-900 rounded-lg w-1/3 border border-neutral-800" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="h-32 bg-neutral-900 rounded-xl border border-neutral-800" />
            <div className="h-32 bg-neutral-900 rounded-xl border border-neutral-800" />
            <div className="h-32 bg-neutral-900 rounded-xl border border-neutral-800" />
            <div className="h-32 bg-neutral-900 rounded-xl border border-neutral-800" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 h-64 bg-neutral-900 rounded-xl border border-neutral-800" />
            <div className="h-64 bg-neutral-900 rounded-xl border border-neutral-800" />
          </div>
          <div className="h-64 bg-neutral-900 rounded-xl border border-neutral-800" />
        </div>
      </ViewTransition>
    );
  }

  if (workspaceMode === 'demo' && simulationMode === 'clean') {
    return (
      <ViewTransition transitionKey="clean">
        <div className="p-12 text-center max-w-xl mx-auto space-y-4 my-20 bg-[#0a0a0a] border border-neutral-800 rounded-xl">
          <div className="w-12 h-12 rounded-full bg-neutral-900 border border-neutral-800 text-emerald-400 flex items-center justify-center mx-auto">
            <Check className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-neutral-100">
            Infraestructura 100% Conforme y Segura
          </h2>
          <p className="text-xs text-neutral-400">
            No se detectaron violaciones al CIS GCP Benchmark ni configuraciones permisivas en los recursos auditados.
          </p>
        </div>
      </ViewTransition>
    );
  }

  if (workspaceMode === 'demo' && simulationMode === 'error') {
    return (
      <ViewTransition transitionKey="error">
        <div className="p-12 text-center max-w-xl mx-auto space-y-4 my-20 bg-[#0a0a0a] border border-neutral-800 rounded-xl">
          <div className="w-12 h-12 rounded-full bg-neutral-900 border border-neutral-800 text-red-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-neutral-100">
            IAM Permission Denied (HTTP 403 Forbidden)
          </h2>
          <p className="text-xs text-neutral-400">
            La cuenta de servicio carece del permiso <code className="text-red-300 font-mono text-[11px]">cloudasset.assets.searchAllResources</code> para el proyecto seleccionado.
          </p>
        </div>
      </ViewTransition>
    );
  }

  const renderSection = () => {
    if (workspaceMode === 'gcp') {
      if (activeSection === 'overview') return <LiveWorkspaceOverview />;
      if (activeSection === 'scans') return <LiveScanSummary />;
    }

    switch (activeSection) {
      case 'overview':
        return <PostureOverview />;
      case 'findings':
        return <SecurityFindingsView />;
      case 'scans':
        return <ScansAndAuditsView />;
      case 'resources':
        return <CloudResourcesView />;
      case 'compliance':
        return <ComplianceView />;
      case 'protocol':
        return <ResearchProtocolView />;
      default:
        return <PostureOverview />;
    }
  };

  return (
    <ViewTransition transitionKey={activeSection}>
      <React.Suspense fallback={<PageFallback />}>{renderSection()}</React.Suspense>
    </ViewTransition>
  );
};

const DashboardApp: React.FC = () => (
  <CSPMProvider>
    <div className="min-h-screen bg-black text-neutral-100 flex flex-row overflow-x-hidden selection:bg-white/20 selection:text-white">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto bg-black">
        <TopNav />
        <main className="flex-1 bg-black">
          <DashboardContent />
        </main>
      </div>

      <CommandPalette />
      <Toast />
    </div>
  </CSPMProvider>
);

export default function App() {
  const [route, setRoute] = React.useState<ProductRoute>(() => parseProductRoute(window.location.hash));

  React.useEffect(() => {
    if (!window.location.hash) window.history.replaceState(null, '', productHash({ kind: 'landing' }));
    const handleRouteChange = () => setRoute(parseProductRoute(window.location.hash));
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  const navigate = React.useCallback((nextRoute: ProductRoute) => {
    const nextHash = productHash(nextRoute);
    if (window.location.hash === nextHash) {
      setRoute(nextRoute);
      return;
    }
    window.location.hash = nextHash;
  }, []);

  const completeOnboarding = React.useCallback(() => {
    window.localStorage.setItem('cinder:onboarding-complete', 'true');
    navigate({ kind: 'connect' });
  }, [navigate]);

  const continueFromLogin = React.useCallback((email: string) => {
    window.localStorage.setItem('cinder:preview-session', JSON.stringify({ email }));
    const onboardingComplete = window.localStorage.getItem('cinder:onboarding-complete') === 'true';
    navigate({ kind: onboardingComplete ? 'connect' : 'onboarding' });
  }, [navigate]);

  const enterDemo = React.useCallback(() => {
    window.localStorage.setItem('cinder:workspace-mode', 'demo');
    navigate({ kind: 'dashboard', section: 'overview' });
  }, [navigate]);

  const enterConnectedWorkspace = React.useCallback(() => {
    window.localStorage.setItem('cinder:workspace-mode', 'gcp');
    navigate({ kind: 'dashboard', section: 'resources' });
  }, [navigate]);

  let content: React.ReactNode;
  switch (route.kind) {
    case 'landing':
      content = (
        <LandingPage
          onLogin={() => navigate({ kind: 'login' })}
          onTryDemo={() => navigate({ kind: 'onboarding' })}
        />
      );
      break;
    case 'login':
      content = (
        <LoginPage
          onBack={() => navigate({ kind: 'landing' })}
          onContinue={continueFromLogin}
          onDemo={() => navigate({ kind: 'onboarding' })}
        />
      );
      break;
    case 'onboarding':
      content = (
        <OnboardingPage
          onBack={() => navigate({ kind: 'landing' })}
          onComplete={completeOnboarding}
          onSkip={completeOnboarding}
        />
      );
      break;
    case 'connect':
      content = (
        <ConnectionSetupPage
          onBack={() => navigate({ kind: 'onboarding' })}
          onEnterDemo={enterDemo}
          onEnterConnected={enterConnectedWorkspace}
        />
      );
      break;
    case 'dashboard':
      content = <DashboardApp />;
      break;
  }

  return (
    <DashboardErrorBoundary>
      {content}
    </DashboardErrorBoundary>
  );
}
