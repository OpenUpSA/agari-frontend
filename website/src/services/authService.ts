import { serviceUrls } from '@/constants/serviceUrls';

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
  
  private keycloakConfig = {
    clientId: 'dms',
    clientSecret: 'VDyLEjGR3xDQvoQlrHq5AB6OwbW0Refc',
  };
  
  private getKeycloakBaseUrl() {
    return `${serviceUrls.keycloak}/realms/agari/protocol/openid-connect`;
  }
  
  private getRedirectUri(): string {
    if (typeof window === 'undefined') {
      return 'http://localhost:3000';
    }
    
    return window.location.origin;
  }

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
    }
  }

  private safeRemoveItem(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(key);
    } catch (error) {
    }
  }

  async requestMagicLink(email: string, sendEmail: boolean = true): Promise<any> {
    const baseUrl = this.getKeycloakBaseUrl();
    
    const tokenResponse = await fetch(`${baseUrl}/token`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: new URLSearchParams({
        client_id: this.keycloakConfig.clientId,
        client_secret: this.keycloakConfig.clientSecret,
        grant_type: 'client_credentials'
      })
    });

    if (!tokenResponse.ok) {
      throw new Error('Failed to get admin token');
    }

    const { access_token } = await tokenResponse.json();

    const keycloakBaseUrl = `${serviceUrls.keycloak}/realms/agari`;
    const magicLinkUrl = `${keycloakBaseUrl}/magic-link`;
    const response = await fetch(magicLinkUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        email,
        client_id: this.keycloakConfig.clientId,
        redirect_uri: this.getRedirectUri(),
        expiration_seconds: 3600,
        force_create: true,
        send_email: sendEmail
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error_description || 'Failed to generate magic link');
    }

    return await response.json();
  }

  async getUserPermissions(): Promise<{
    user: {
      user_id: string;
      username: string;
      email: string;
      organisation_id: string[];
      roles: string[];
      attributes: {
        'project-admin'?: string[];
        'project-contributor'?: string[];
        'project-viewer'?: string[];
        'study-contributor'?: string[];
      };
      accepted_terms?: boolean;
    };
    permissions: {
      manage_project_users: string[];
      submit_to_study: string[];
      add_org_members: string[];
      remove_org_members: string[];
      create_project: string[];
      [key: string]: string[];
    };
  }> {
    const token = this.getToken();
    if (!token) throw new Error('No token available');
    
    const headers = { 'Authorization': `Bearer ${token}` };

    const [userResponse, permissionsResponse] = await Promise.all([
      fetch(`${serviceUrls.folio}/info/whoami`, { headers }),
      fetch(`${serviceUrls.folio}/info/permissions`, { headers })
    ]);
    
    if (!userResponse.ok || !permissionsResponse.ok) {
      throw new Error('Failed to fetch user permissions');
    }
    
    const [user, permissions] = await Promise.all([
      userResponse.json(),
      permissionsResponse.json()
    ]);
    
    return { user, permissions };
  }

  async createUserMagicLink(
    email: string,
    sendEmail: boolean = true
  ): Promise<{ message: string; email: string; user_id: string }> {
    const keycloakBaseUrl = `${serviceUrls.keycloak}/realms/agari`;
    
    const tokenResponse = await fetch(`${keycloakBaseUrl}/protocol/openid-connect/token`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: new URLSearchParams({
        client_id: this.keycloakConfig.clientId,
        client_secret: this.keycloakConfig.clientSecret,
        grant_type: 'client_credentials'
      })
    });

    if (!tokenResponse.ok) {
      throw new Error('Failed to get admin token');
    }

    const { access_token } = await tokenResponse.json();
    
    const response = await fetch(`${serviceUrls.folio}/users/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        email,
        redirect_uri: this.getRedirectUri(),
        expiration_seconds: 3600,
        send_email: sendEmail
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new Error(error.message || `Failed to create user with magic link: ${response.status}`);
    }

    return await response.json();
  }

  async acceptTerms(): Promise<void> {
    const token = this.getToken();
    if (!token) throw new Error('No token available');
    
    try {
      const userInfoResponse = await fetch(`${serviceUrls.folio}/info/whoami`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!userInfoResponse.ok) {
        throw new Error('Failed to get user info');
      }
      
      const userInfo = await userInfoResponse.json();
      
      const getUserResponse = await fetch(`${serviceUrls.folio}/users/${userInfo.user_id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!getUserResponse.ok) {
        throw new Error('Failed to get user data');
      }
      
      const userData = await getUserResponse.json();

      const response = await fetch(`${serviceUrls.folio}/users/${userInfo.user_id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...userData,
          accepted_terms: true
        })
      });
      
      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        throw new Error(`Failed to save terms acceptance: ${response.status} - ${errorText}`);
      }
      
    } catch (error) {
      throw error;
    }
  }

  async inviteUserWithRole(
    email: string, 
    sendEmail: boolean = true, 
    projectId?: string,
    role?: string
  ): Promise<{ user_id: string; email: string; magic_link?: string }> {
    const keycloakBaseUrl = `${serviceUrls.keycloak}/realms/agari`;
    
    const tokenResponse = await fetch(`${keycloakBaseUrl}/protocol/openid-connect/token`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: new URLSearchParams({
        client_id: this.keycloakConfig.clientId,
        client_secret: this.keycloakConfig.clientSecret,
        grant_type: 'client_credentials'
      })
    });
  
    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json().catch(() => ({}));
      throw new Error(`Failed to get admin token: ${tokenResponse.status} - ${JSON.stringify(errorData)}`);
    }
  
    const { access_token } = await tokenResponse.json();
  
    const magicLinkUrl = `${keycloakBaseUrl}/magic-link`;
    
    const response = await fetch(magicLinkUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        email,
        client_id: this.keycloakConfig.clientId,
        redirect_uri: this.getRedirectUri(),
        expiration_seconds: 3600,
        force_create: true,
        send_email: sendEmail
      })
    });
  
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error_description: 'Unknown error' }));
      throw new Error(error.error_description || `Failed to invite user: ${response.status}`);
    }
  
    return await response.json();
  }
  
  async getUserInfo(): Promise<{ sub: string; email: string; preferred_username?: string }> {
    const token = this.getToken();
    if (!token) throw new Error('No token available');
    
    const userInfoUrl = `${serviceUrls.keycloak}/realms/agari/protocol/openid-connect/userinfo`;
    
    const response = await fetch(userInfoUrl, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      throw new Error('Failed to get user info');
    }
    
    return await response.json();
  }
  
  async exchangeCodeForToken(code: string): Promise<KeycloakTokenResponse> {
    const baseUrl = this.getKeycloakBaseUrl();
    
    const url = `${baseUrl}/token`;
    
    const formData = new URLSearchParams({
      client_id: this.keycloakConfig.clientId,
      client_secret: this.keycloakConfig.clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.getRedirectUri()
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
        throw new Error(error.error_description || 'Token exchange failed');
      }
      
      this.setToken(data);

      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Network error during token exchange');
    }
  }

  async login(username: string, password: string): Promise<KeycloakTokenResponse> {
    const baseUrl = this.getKeycloakBaseUrl();
    const url = `${baseUrl}/token`;
    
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
    const refreshToken = this.safeGetItem(this.refreshTokenKey);
    
    if (refreshToken) {
      try {
        const logoutUrl = `${serviceUrls.keycloak}/realms/agari/protocol/openid-connect/logout`;
        
        const formData = new URLSearchParams({
          client_id: this.keycloakConfig.clientId,
          client_secret: this.keycloakConfig.clientSecret,
          refresh_token: refreshToken
        });

        await fetch(logoutUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: formData
        });
        
      } catch (error) {
        console.error('Keycloak logout error:', error);
      }
    }
    
    this.clearToken();
    this.safeRemoveItem('agari_fresh_login');
    
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  // ---------- Token methods ----------
  getToken(): string | null {
    return this.safeGetItem(this.tokenKey);
  }

  storeAccessToken(accessToken: string): void {
    this.safeSetItem(this.tokenKey, accessToken);
    
    try {
      const payload = JSON.parse(atob(accessToken.split('.')[1]));
      const expiryTime = payload.exp * 1000;
      this.safeSetItem(this.tokenExpiryKey, expiryTime.toString());
    } catch (error) {
      const expiryTime = Date.now() + (3600 * 1000);
      this.safeSetItem(this.tokenExpiryKey, expiryTime.toString());
    }
  }

  setTokenFromResponse(tokenResponse: {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    refresh_expires_in?: number;
    token_type: string;
  }): void {
    this.safeSetItem(this.tokenKey, tokenResponse.access_token);
    this.safeSetItem(this.refreshTokenKey, tokenResponse.refresh_token);
    
    const expiryTime = Date.now() + (tokenResponse.expires_in * 1000);
    this.safeSetItem(this.tokenExpiryKey, expiryTime.toString());
  }

  async refreshAccessToken(): Promise<string> {
    const refreshToken = this.safeGetItem(this.refreshTokenKey);
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const baseUrl = this.getKeycloakBaseUrl();
    const url = `${baseUrl}/token`;
    
    const formData = new URLSearchParams({
      client_id: this.keycloakConfig.clientId,
      client_secret: this.keycloakConfig.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken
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
        console.error('Token refresh failed:', error.error_description);
        await this.logout();
        throw new Error(error.error_description || 'Token refresh failed');
      }

      this.setToken(data);
      return data.access_token;
    } catch (error) {
      this.clearToken();
      throw error;
    }
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token;
  }

  // ---------- Helper methods ----------
  private setToken(tokenResponse: KeycloakTokenResponse): void {
    this.safeSetItem(this.tokenKey, tokenResponse.access_token);
    this.safeSetItem(this.refreshTokenKey, tokenResponse.refresh_token);
    
    const expiryTime = Date.now() + (tokenResponse.expires_in * 1000);
    this.safeSetItem(this.tokenExpiryKey, expiryTime.toString());
  }

  private clearToken(): void {
    this.safeRemoveItem(this.tokenKey);
    this.safeRemoveItem(this.refreshTokenKey);
    this.safeRemoveItem(this.tokenExpiryKey);
  }

  // ---------- Utility methods ----------
  debugToken(): void {
    const token = this.getToken();
    if (token) {
      
      // Check if it's a valid JWT structure
      try {
        const header = JSON.parse(atob(token.split('.')[0]));
      } catch (e) {
      }
    } else {
    }
  }

  async handleExpiredSession(): Promise<boolean> {
    const refreshToken = this.safeGetItem(this.refreshTokenKey);
    if (!refreshToken) {
      this.clearToken();
      return false;
    }

    try {
      await this.refreshAccessToken();
      return true;
    } catch (error) {
      this.clearToken();
      return false;
    }
  }
}

export const authService = new AuthService();

