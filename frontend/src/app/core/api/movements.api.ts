import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Movement {
  id: number;
  transactionId: string;
  type: string;
  description: string | null;
  direction: 'DEBIT' | 'CREDIT';
  amount: number;
  balanceAfter: number;
  createdAt: string;
}

export interface MovementPage {
  items: Movement[];
  nextCursor: number | null;
}

@Injectable({ providedIn: 'root' })
export class MovementsApi {
  private readonly http = inject(HttpClient);

  list(accountId: string, cursor: number | null, limit = 20): Observable<MovementPage> {
    let params = new HttpParams().set('limit', limit);
    if (cursor !== null) {
      params = params.set('cursor', cursor);
    }
    return this.http.get<MovementPage>(`/api/v1/accounts/${accountId}/movements`, { params });
  }

  listRecent(limit = 8): Observable<RecentMovementPage> {
    return this.http.get<RecentMovementPage>('/api/v1/movements', {
      params: new HttpParams().set('limit', limit),
    });
  }
}

export interface RecentMovement {
  id: number;
  accountId: string;
  transactionId: string;
  type: string;
  description: string | null;
  direction: 'DEBIT' | 'CREDIT';
  amount: number;
  createdAt: string;
}

export interface RecentMovementPage {
  items: RecentMovement[];
  nextCursor: number | null;
}
