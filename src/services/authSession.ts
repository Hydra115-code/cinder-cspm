const TOKEN_KEY = 'cinder:oidc-token';
const PROFILE_KEY = 'cinder:preview-session';
const ORGANIZATION_KEY = 'cinder:organization-id';
const PROJECT_KEY = 'cinder:project-id';
const GOOGLE_SCRIPT_ID = 'google-identity-services';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityApi {
  accounts: {
    id: {
      initialize(options: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
      }): void;
      renderButton(element: HTMLElement, options: Record<string, string | number | boolean>): void;
    };
  };
}

type GoogleWindow = Window & { google?: GoogleIdentityApi };

const decodePayload = (credential: string): Record<string, unknown> => {
  const payload = credential.split('.')[1];
  if (!payload) throw new Error('Google no devolvió un token de identidad válido.');
  const unpadded = payload.replace(/-/g, '+').replace(/_/g, '/');
  const normalized = unpadded.padEnd(Math.ceil(unpadded.length / 4) * 4, '=');
  const decoded = JSON.parse(decodeURIComponent(Array.from(atob(normalized), (character) =>
    `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''))) as unknown;
  if (!decoded || typeof decoded !== 'object') throw new Error('El perfil de identidad es inválido.');
  return decoded as Record<string, unknown>;
};

export const saveOidcSession = (credential: string): { email: string } => {
  const payload = decodePayload(credential);
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  if (!email) throw new Error('La cuenta de Google no proporcionó un correo verificable.');
  window.sessionStorage.setItem(TOKEN_KEY, credential);
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify({ email, authentication: 'oidc' }));
  return { email };
};

export const getAuthorizationHeaders = (): Record<string, string> => {
  if (typeof window === 'undefined') return {};
  const token = window.sessionStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const clearAuthenticationSession = (): void => {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(PROFILE_KEY);
  window.localStorage.removeItem(ORGANIZATION_KEY);
  window.localStorage.removeItem(PROJECT_KEY);
};

const loadGoogleIdentity = async (): Promise<GoogleIdentityApi> => {
  const current = (window as GoogleWindow).google;
  if (current) return current;

  await new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('No fue posible cargar Google Identity Services.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.id = GOOGLE_SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('No fue posible cargar Google Identity Services.'));
    document.head.appendChild(script);
  });

  const google = (window as GoogleWindow).google;
  if (!google) throw new Error('Google Identity Services no está disponible.');
  return google;
};

export const renderGoogleSignInButton = async (
  element: HTMLElement,
  clientId: string,
  onSuccess: (profile: { email: string }) => void,
  onError: (message: string) => void,
): Promise<void> => {
  try {
    const google = await loadGoogleIdentity();
    google.accounts.id.initialize({
      client_id: clientId,
      auto_select: false,
      cancel_on_tap_outside: true,
      callback: (response) => {
        try {
          if (!response.credential) throw new Error('Google no devolvió una credencial.');
          onSuccess(saveOidcSession(response.credential));
        } catch (error) {
          onError(error instanceof Error ? error.message : 'No fue posible iniciar sesión.');
        }
      },
    });
    element.replaceChildren();
    google.accounts.id.renderButton(element, {
      type: 'standard',
      theme: 'filled_black',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      width: 384,
    });
  } catch (error) {
    onError(error instanceof Error ? error.message : 'No fue posible cargar el inicio de sesión.');
  }
};
