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

/** The server refused the refresh token: the session is really over. */
export class SessionRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SessionRejectedError';
  }
}

const LOGIN_FAILED_MESSAGE = 'Login failed. Please check your connection and try again.';

class AuthService {
  private tokenKey = 'agari_access_token';
  private refreshTokenKey = 'agari_refresh_token';
  private tokenExpiryKey = 'agari_token_expiry';
  private refreshInFlight: Promise<string> | null = null;
  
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
    console.warn('requestMagicLink is deprecated, use createUserMagicLink instead');
    return this.createUserMagicLink(email, sendEmail);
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

  /**
   * True when the SPA talks to the v2 Django platform rather than the v1
   * services. The v2 image build rewrites both URLs to the platform's
   * single origin (agari-stack/images/Dockerfile.frontend fails the build if it
   * cannot), while v1 serves them from two different hosts.
   */
  private isPlatformV2(): boolean {
    return serviceUrls.keycloak === serviceUrls.folio;
  }

  /**
   * v2: ask the platform to email a sign-in link. The link only ever travels by
   * email; nothing here sees it, and no machine token is involved.
   */
  private async requestSignInLink(
    email: string
  ): Promise<{ message: string; email: string; user_id: string }> {
    let response: Response;
    try {
      response = await fetch(`${serviceUrls.folio}/users/sign-in-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } catch {
      // Network failure (UAT FAIL-05).
      throw new Error(LOGIN_FAILED_MESSAGE);
    }

    if (response.status === 404) {
      throw new Error('NO_ACCOUNT_FOUND');
    }
    if (response.status === 429) {
      throw new Error('Too many sign-in links were requested for this address. Please wait a while and try again.');
    }
    if (response.status >= 500) {
      throw new Error(LOGIN_FAILED_MESSAGE);
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: '' }));
      throw new Error(error.error || LOGIN_FAILED_MESSAGE);
    }

    return { message: 'Magic link sent successfully', email, user_id: '' };
  }

  async createUserMagicLink(
    email: string,
    sendEmail: boolean = true
  ): Promise<{ message: string; email: string; user_id: string }> {
    if (this.isPlatformV2()) {
      return this.requestSignInLink(email);
    }

    // v1 only. Remove once v1 is retired: v2 refuses this flow, because the
    // machine token it relies on let anyone mint a sign-in link for anyone.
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
    
    const checkResponse = await fetch(`${serviceUrls.folio}/info/userid`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email
      })
    });
  
    if (!checkResponse.ok) {
      const error = await checkResponse.json().catch(() => ({ error: 'Unknown error' }));
      
      if (error.error && error.error.includes('not found')) {
        throw new Error('NO_ACCOUNT_FOUND');
      }
      
      throw new Error(error.error || 'Failed to verify account');
    }
  
    const magicLinkResponse = await fetch(`${serviceUrls.folio}/users/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        redirect_uri: this.getRedirectUri(),
        send_email: sendEmail
      })
    });
  
    if (!magicLinkResponse.ok) {
      const error = await magicLinkResponse.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || 'Failed to generate magic link');
    }
  
    const data = await magicLinkResponse.json();
    
    return {
      message: sendEmail ? 'Magic link sent successfully' : 'Magic link created successfully',
      email: email,
      user_id: data.user_id
    };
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
      }
    }
    
    this.clearToken();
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

  /**
   * Exchange the refresh token for a new access token.
   *
   * Concurrent callers share one request: on boot several API calls can
   * find the access token expired at once. Tokens are wiped only when the
   * server actually rejects the refresh token (400/401). A network failure
   * (offline, or the browser aborting the request because the user
   * navigated away mid-refresh) keeps the session, so the next attempt can
   * still succeed instead of silently signing the user out.
   */
  refreshAccessToken(): Promise<string> {
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.doRefreshAccessToken().finally(() => {
        this.refreshInFlight = null;
      });
    }
    return this.refreshInFlight;
  }

  private async doRefreshAccessToken(): Promise<string> {
    const refreshToken = this.safeGetItem(this.refreshTokenKey);
    if (!refreshToken) {
      this.clearToken();
      throw new SessionRejectedError('No refresh token available');
    }

    const baseUrl = this.getKeycloakBaseUrl();
    const url = `${baseUrl}/token`;
    
    const formData = new URLSearchParams({
      client_id: this.keycloakConfig.clientId,
      client_secret: this.keycloakConfig.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    });

    const response = await fetch(url, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: formData
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = data as Partial<KeycloakErrorResponse>;
      const message = error.error_description || 'Token refresh failed';
      if (response.status === 400 || response.status === 401) {
        this.clearToken();
        throw new SessionRejectedError(message);
      }
      throw new Error(message);
    }

    this.setToken(data as KeycloakTokenResponse);
    return (data as KeycloakTokenResponse).access_token;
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
    } catch {
      // refreshAccessToken already cleared the tokens if the server
      // rejected them; a network failure leaves the session for a retry.
      return false;
    }
  }
}

export const authService = new AuthService();

