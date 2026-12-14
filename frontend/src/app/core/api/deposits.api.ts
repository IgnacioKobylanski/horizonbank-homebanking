import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface DepositResult {
  transactionId: string;
  accountId: string;
  amount: number;
  balance: number;
}

@Injectable({ providedIn: 'root' })
export class DepositsApi {
  private readonly http = inject(HttpClient);

  create(accountId: string, amount: number): Observable<DepositResult> {
    return this.http.post<DepositResult>(`/api/v1/accounts/${accountId}/deposits`, { amount });
  }
}