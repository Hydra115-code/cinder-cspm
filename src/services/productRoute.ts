export const DASHBOARD_SECTIONS = [
  'overview',
  'findings',
  'resources',
  'scans',
  'compliance',
  'protocol',
] as const;

export type DashboardSection = (typeof DASHBOARD_SECTIONS)[number];
export type PublicRoute = 'landing' | 'login' | 'onboarding' | 'connect';

export type ProductRoute =
  | { kind: PublicRoute }
  | { kind: 'dashboard'; section: DashboardSection };

const isDashboardSection = (value: string): value is DashboardSection =>
  DASHBOARD_SECTIONS.includes(value as DashboardSection);

export const parseProductRoute = (hash: string): ProductRoute => {
  const path = hash.replace(/^#\/?/, '').replace(/\/$/, '');

  if (!path) return { kind: 'landing' };
  if (path === 'login') return { kind: 'login' };
  if (path === 'onboarding') return { kind: 'onboarding' };
  if (path === 'connect') return { kind: 'connect' };

  if (path.startsWith('app/')) {
    const section = path.slice(4);
    return {
      kind: 'dashboard',
      section: isDashboardSection(section) ? section : 'overview',
    };
  }

  // Compatibility with links created before the public product flow existed.
  if (isDashboardSection(path)) return { kind: 'dashboard', section: path };

  return { kind: 'landing' };
};

export const productHash = (route: ProductRoute): string => {
  if (route.kind === 'landing') return '#/';
  if (route.kind === 'dashboard') return `#/app/${route.section}`;
  return `#/${route.kind}`;
};

export const dashboardHash = (section: DashboardSection): string =>
  productHash({ kind: 'dashboard', section });

export const getDashboardSectionFromHash = (hash: string): DashboardSection => {
  const route = parseProductRoute(hash);
  return route.kind === 'dashboard' ? route.section : 'overview';
};
