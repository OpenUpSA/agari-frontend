// services/authService.ts
export interface KeycloakTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_expires_in: number;
  refresh_token: string;
  token_type: string;
  'not-before-policy': number;
  session_state: string;
  scope: string;
}

interface KeycloakErrorResponse {
  error: string;
  error_description: string;
}

class AuthService {
  private tokenKey = 'agari_access_token';
  private refreshTokenKey = 'agari_refresh_token';
  private tokenExpiryKey = 'agari_token_expiry';
  
  // Keycloak configuration - hardcoded values
  private keycloakConfig = {
    baseUrl: 'https://keycloak-ilifu.openup.org.za/realms/agari/protocol/openid-connect',
    clientId: 'dms',
    clientSecret: 'VDyLEjGR3xDQvoQlrHq5AB6OwbW0Refc'
  };

  // ---------- Safe storage helpers ----------
  private safeGetItem(key: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private safeSetItem(key: string, value: string): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn('Failed to save to localStorage:', error);
    }
  }

  private safeRemoveItem(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn('Failed to remove from localStorage:', error);
    }
  }

  // ---------- Main auth methods ----------
  async login(username: string, password: string): Promise<KeycloakTokenResponse> {
    const url = `${this.keycloakConfig.baseUrl}/token`;
    
    const formData = new URLSearchParams({
      username,
      password,
      grant_type: 'password',
      client_id: this.keycloakConfig.clientId,
      client_secret: this.keycloakConfig.clientSecret,
      scope: 'openid profile email'
    });

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json'
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        const error = data as KeycloakErrorResponse;
        throw new Error(error.error_description || 'Authentication failed');
      }
      
      // Store token
      this.setToken(data);

      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Network error during authentication');
    }
  }

  async logout(): Promise<void> {
    // Simple client-side logout - clear local tokens
    this.clearToken();
  }

  // ---------- Token methods ----------
  getToken(): string | null {
    return this.safeGetItem(this.tokenKey);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token;
  }

  // ---------- Helper methods ----------
  private setToken(tokenResponse: KeycloakTokenResponse): void {
    this.safeSetItem(this.tokenKey, tokenResponse.access_token);
  }

  private clearToken(): void {
    this.safeRemoveItem(this.tokenKey);
  }

  // ---------- Utility methods ----------
  // Future: User info will come from magic link authentication
  // No token validation needed - handled by Keycloak backend
  debugToken(): void {
    const token = this.getToken();
    if (token) {
      console.log('Token length:', token.length);
      console.log('Token preview:', token.substring(0, 50) + '...');
      console.log('Token parts (should be 3):', token.split('.').length);
      
      // Check if it's a valid JWT structure
      try {
        const header = JSON.parse(atob(token.split('.')[0]));
        console.log('JWT header:', header);
      } catch (e) {
        console.error('Invalid JWT header:', e);
      }
    } else {
      console.log('No token found');
    }
  }
}

export const authService = new AuthService();
