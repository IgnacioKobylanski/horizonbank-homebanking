import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, shareReplay, tap, throwError } from 'rxjs';

interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

const REFRESH_KEY = 'hb.refreshToken';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private accessToken: string | null = null;
  private refreshInFlight$: Observable<string> | null = null;
  private readonly loggedInState = signal(this.readRefreshToken() !== null);

  readonly loggedIn = this.loggedInState.asReadonly();

  getAccessToken(): string | null {
    return this.accessToken;
  }

  login(email: string, password: string): Observable<void> {
    return this.http
      .post<TokenResponse>('/api/v1/auth/login', { email, password })
      .pipe(
        tap((tokens) => this.storeTokens(tokens)),
        map(() => undefined),
      );
  }

  refresh(): Observable<string> {
    const refreshToken = this.readRefreshToken();
    if (!refreshToken) {
      this.clearSession();
      return throwError(() => new Error('No refresh token'));
    }
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.http
        .post<TokenResponse>('/api/v1/auth/refresh', { refreshToken })
        .pipe(
          tap((tokens) => this.storeTokens(tokens)),
          map((tokens) => tokens.accessToken),
          catchError((error) => {
            this.clearSession();
            return throwError(() => error);
          }),
          finalize(() => (this.refreshInFlight$ = null)),
          shareReplay(1),
        );
    }
    return this.refreshInFlight$;
  }

  logout(): void {
    this.clearSession();
  }

  private storeTokens(tokens: TokenResponse): void {
    this.accessToken = tokens.accessToken;
    try {
      localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    } catch {
      // storage unavailable: the session will not survive a page reload
    }
    this.loggedInState.set(true);
  }

  private clearSession(): void {
    this.accessToken = null;
    try {
      localStorage.removeItem(REFRESH_KEY);
    } catch {
      // nothing to clear
    }
    this.loggedInState.set(false);
  }

  private readRefreshToken(): string | null {
    try {
      return localStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  }
}