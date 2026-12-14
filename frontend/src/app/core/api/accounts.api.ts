import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Account {
  id: string;
  accountNumber: string;
  alias: string | null;
  currency: string;
  type: string;
  balance: number;
}

export interface CreateAccountRequest {
  currency: string;
  type: 'SAVINGS' | 'CHECKING';
  alias?: string;
}

@Injectable({ providedIn: 'root' })
export class AccountsApi {
  private readonly http = inject(HttpClient);

  list(): Observable<Account[]> {
    return this.http.get<Account[]>('/api/v1/accounts');
  }

  get(id: string): Observable<Account> {
    return this.http.get<Account>(`/api/v1/accounts/${id}`);
  }

  create(request: CreateAccountRequest): Observable<Account> {
    return this.http.post<Account>('/api/v1/accounts', request);
  }
}
