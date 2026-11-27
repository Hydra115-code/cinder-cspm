import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { Finding, ScanExecution, GCPProject, MonitoredResource, ServiceDistribution, TrendPoint, CISRequirement, SecurityNotification } from '../types/cspm';
import {
  createCSPMDataSource,
  createMockSnapshot,
  CSPMDataSourceError,
  CSPMDataSnapshot,
  DataSourceKind,
  WorkspaceMode,
} from '../services/cspmDataSource';
import {
  DASHBOARD_SECTIONS,
  dashboardHash,
  getDashboardSectionFromHash,
  type DashboardSection,
} from '../services/productRoute';

export type NavigationSection = DashboardSection;
export type SimulationMode = 'default' | 'skeleton' | 'clean' | 'error';

const INITIAL_SNAPSHOT = createMockSnapshot();

const getSectionFromHash = (): NavigationSection => {
  if (typeof window === 'undefined') return 'overview';
  return getDashboardSectionFromHash(window.location.hash);
};

interface CSPMContextType {
  activeSection: NavigationSection;
  setActiveSection: (sec: NavigationSection) => void;
  selectedProject: GCPProject;
  setSelectedProject: (proj: GCPProject) => void;
  projects: GCPProject[];
  resources: MonitoredResource[];
  findings: Finding[];
  scans: ScanExecution[];
  notifications: SecurityNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  selectedFinding: Finding | null;
  setSelectedFindingId: (id: string | null) => void;
  isSidebarCollapsed: boolean;
  setIsSidebarCollapsed: (v: boolean | ((prev: boolean) => boolean)) => void;
  toggleSidebar: () => void;
  isMobileSidebarOpen: boolean;
  setIsMobileSidebarOpen: (open: boolean) => void;
  isLiveScanRunning: boolean;
  liveScanProgress: number;
  triggerLiveScan: () => void;
  abortLiveScan: () => void;
  simulationMode: SimulationMode;
  setSimulationMode: (mode: SimulationMode) => void;
  serviceDistributions: ServiceDistribution[];
  trendHistory: TrendPoint[];
  cisBenchmarks: CISRequirement[];
  researchProtocol: CSPMDataSnapshot['researchProtocol'];
  dataSourceKind: DataSourceKind;
  workspaceMode: WorkspaceMode;
  dataSourceStatus: 'loading' | 'ready' | 'error';
  dataSourceError: string | null;
  reloadDataSource: () => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
  toastMessage: { text: string; type: 'success' | 'info' | 'error' } | null;
}

const CSPMContext = createContext<CSPMContextType | undefined>(undefined);

export const CSPMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workspaceMode] = useState<WorkspaceMode>(() => window.localStorage.getItem('cinder:workspace-mode') === 'gcp' ? 'gcp' : 'demo');
  const [activeSection, setActiveSectionState] = useState<NavigationSection>(getSectionFromHash);
  const [dataSource] = useState(() => createCSPMDataSource(
    import.meta.env.VITE_DATA_SOURCE,
    import.meta.env.VITE_CSPM_API_URL,
    workspaceMode,
  ));
  const [projects, setProjects] = useState<GCPProject[]>(INITIAL_SNAPSHOT.projects);
  const [resources, setResources] = useState<MonitoredResource[]>(INITIAL_SNAPSHOT.resources);
  const [selectedProject, setSelectedProject] = useState<GCPProject>(INITIAL_SNAPSHOT.projects[0]);
  const [findings, setFindings] = useState<Finding[]>(INITIAL_SNAPSHOT.findings);
  const [scans, setScans] = useState<ScanExecution[]>(INITIAL_SNAPSHOT.scans);
  const [notifications, setNotifications] = useState<SecurityNotification[]>(INITIAL_SNAPSHOT.notifications);
  const [serviceDistributions, setServiceDistributions] = useState<ServiceDistribution[]>(INITIAL_SNAPSHOT.serviceDistributions);
  const [trendHistory, setTrendHistory] = useState<TrendPoint[]>(INITIAL_SNAPSHOT.trendHistory);
  const [cisBenchmarks, setCisBenchmarks] = useState<CISRequirement[]>(INITIAL_SNAPSHOT.cisBenchmarks);
  const [researchProtocol, setResearchProtocol] = useState<CSPMDataSnapshot['researchProtocol']>(INITIAL_SNAPSHOT.researchProtocol);
  const [dataSourceStatus, setDataSourceStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [dataSourceError, setDataSourceError] = useState<string | null>(null);
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isLiveScanRunning, setIsLiveScanRunning] = useState<boolean>(false);
  const [liveScanProgress, setLiveScanProgress] = useState<number>(0);
  const [simulationMode, setSimulationMode] = useState<SimulationMode>('default');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const applySnapshot = useCallback((snapshot: CSPMDataSnapshot) => {
    setProjects(snapshot.projects);
    setResources(snapshot.resources);
    setSelectedProject((current) => snapshot.projects.find((project) => project.id === current.id) ?? snapshot.projects[0]);
    setFindings(snapshot.findings);
    setScans(snapshot.scans);
    setNotifications(snapshot.notifications);
    setServiceDistributions(snapshot.serviceDistributions);
    setTrendHistory(snapshot.trendHistory);
    setCisBenchmarks(snapshot.cisBenchmarks);
    setResearchProtocol(snapshot.researchProtocol);
  }, []);

  const loadDataSource = useCallback(async (signal?: AbortSignal) => {
    setDataSourceStatus('loading');
    setDataSourceError(null);
    try {
      let snapshot: CSPMDataSnapshot;
      try {
        snapshot = await dataSource.loadDashboard(signal);
      } catch (error) {
        if (!(error instanceof CSPMDataSourceError) || error.status !== 404 || workspaceMode !== 'gcp') throw error;
        snapshot = await dataSource.runScan(signal);
      }
      applySnapshot(snapshot);
      setDataSourceStatus('ready');
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      setDataSourceStatus('error');
      setDataSourceError(error instanceof Error ? error.message : 'No fue posible cargar la fuente de datos.');
      return false;
    }
  }, [applySnapshot, dataSource, workspaceMode]);

  const reloadDataSource = useCallback(() => {
    void loadDataSource();
  }, [loadDataSource]);

  useEffect(() => {
    const controller = new AbortController();
    void loadDataSource(controller.signal);
    return () => controller.abort();
  }, [loadDataSource]);

  const setActiveSection = useCallback((section: NavigationSection) => {
    if (!DASHBOARD_SECTIONS.includes(section)) return;
    setActiveSectionState(section);
    const nextHash = dashboardHash(section);
    if (window.location.hash !== nextHash) window.history.pushState(null, '', nextHash);
  }, []);

  useEffect(() => {
    if (!window.location.hash) window.history.replaceState(null, '', dashboardHash('overview'));
    const handleHistoryChange = () => setActiveSectionState(getSectionFromHash());
    window.addEventListener('hashchange', handleHistoryChange);
    window.addEventListener('popstate', handleHistoryChange);
    return () => {
      window.removeEventListener('hashchange', handleHistoryChange);
      window.removeEventListener('popstate', handleHistoryChange);
    };
  }, []);

  // Keyboard shortcut ⌘K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Live scan simulation progress ticker
  useEffect(() => {
    if (!isLiveScanRunning || workspaceMode === 'gcp') return;
    const interval = setInterval(() => {
      setLiveScanProgress((prev) => {
        if (prev >= 100) {
          setIsLiveScanRunning(false);
          setScans((current) => current.map((scan) =>
            scan.status === 'RUNNING'
              ? {
                  ...scan,
                  status: 'COMPLETED',
                  assetsEvaluated: scan.totalAssets,
                  findingsDelta: { newFindings: 4 },
                  duration: '00m 10s',
                  completedAt: 'Ahora',
                }
              : scan
          ));
          showToast('Simulación completada: 8 recursos evaluados', 'success');
          return 100;
        }
        return prev + 1;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isLiveScanRunning, workspaceMode]);

  const toggleSidebar = () => setIsSidebarCollapsed((prev) => !prev);

  const triggerLiveScan = () => {
    if (workspaceMode === 'gcp') {
      if (isLiveScanRunning) return;
      setIsLiveScanRunning(true);
      showToast('Consultando configuración e IAM en Google Cloud...', 'info');
      void dataSource.runScan().then((snapshot) => {
        applySnapshot(snapshot);
        setDataSourceStatus('ready');
        setDataSourceError(null);
        showToast('Evaluación de sólo lectura finalizada.', 'success');
      }).catch((error) => {
        setDataSourceStatus('error');
        setDataSourceError(error instanceof Error ? error.message : 'La evaluación no pudo completarse.');
        showToast('La evaluación no pudo completarse.', 'error');
      }).finally(() => setIsLiveScanRunning(false));
      return;
    }
    if (isLiveScanRunning) return;
    setLiveScanProgress(5);
    setIsLiveScanRunning(true);
    showToast('Iniciando simulación de escaneo con datos locales...', 'info');
    
    // Add new scan entry
    const newScan: ScanExecution = {
      id: `scan-local-${String(scans.length + 1).padStart(3, '0')}`,
      name: 'Simulación bajo demanda',
      trigger: 'Datos locales de demostración',
      targetScope: selectedProject.name,
      assetsEvaluated: 0,
      totalAssets: selectedProject.resourceCount,
      findingsDelta: { text: 'Evaluación simulada en curso' },
      duration: '00m 00s',
      status: 'RUNNING',
      completedAt: 'Ahora',
    };
    setScans((prev) => [newScan, ...prev]);
  };

  const abortLiveScan = () => {
    setIsLiveScanRunning(false);
    setScans((current) => current.map((scan) =>
      scan.status === 'RUNNING'
        ? {
            ...scan,
            status: 'WARNING',
            findingsDelta: { text: 'Simulación cancelada' },
            duration: '—',
            completedAt: 'Cancelada',
          }
        : scan
    ));
    showToast('Simulación cancelada', 'info');
  };

  const selectedFinding = findings.find((f) => f.id === selectedFindingId) || null;

  const markNotificationRead = (id: string) => {
    setNotifications((current) => current.map((notification) =>
      notification.id === id ? { ...notification, isRead: true } : notification
    ));
  };

  const markAllNotificationsRead = () => {
    setNotifications((current) => current.map((notification) => ({ ...notification, isRead: true })));
  };

  return (
    <CSPMContext.Provider
      value={{
        activeSection,
        setActiveSection,
        selectedProject,
        setSelectedProject,
        projects,
        resources,
        findings,
        scans,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        selectedFinding,
        setSelectedFindingId,
        isSidebarCollapsed,
        setIsSidebarCollapsed,
        toggleSidebar,
        isMobileSidebarOpen,
        setIsMobileSidebarOpen,
        isLiveScanRunning,
        liveScanProgress,
        triggerLiveScan,
        abortLiveScan,
        simulationMode,
        setSimulationMode,
        serviceDistributions,
        trendHistory,
        cisBenchmarks,
        researchProtocol,
        dataSourceKind: dataSource.kind,
        workspaceMode,
        dataSourceStatus,
        dataSourceError,
        reloadDataSource,
        isCommandPaletteOpen,
        setIsCommandPaletteOpen,
        showToast,
        toastMessage,
      }}
    >
      {children}
    </CSPMContext.Provider>
  );
};

export const useCSPM = () => {
  const context = useContext(CSPMContext);
  if (!context) {
    throw new Error('useCSPM must be used within a CSPMProvider');
  }
  return context;
};
