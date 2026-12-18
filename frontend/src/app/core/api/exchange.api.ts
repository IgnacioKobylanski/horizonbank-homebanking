import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type ExchangeSide = 'BUY' | 'SELL';

export interface Rate {
  currency: string;
  clientBuysAt: number;
  clientSellsAt: number;
}

export interface Quote {
  id: string;
  side: ExchangeSide;
  currency: string;
  foreignAmount: number;
  rate: number;
  localAmount: number;
  pesosAccountId: string;
  foreignAccountId: string;
  status: 'OPEN' | 'ACCEPTED';
  expiresAt: string;
  validForSeconds: number;
}

export interface QuoteRequest {
  side: ExchangeSide;
  foreignAmount: number;
  pesosAccountId: string;
  foreignAccountId: string;
}

@Injectable({ providedIn: 'root' })
export class ExchangeApi {
  private readonly http = inject(HttpClient);

  rates(): Observable<Rate[]> {
    return this.http.get<Rate[]>('/api/v1/exchange/rates');
  }

  quote(request: QuoteRequest): Observable<Quote> {
    return this.http.post<Quote>('/api/v1/exchange/quotes', request);
  }

  accept(quoteId: string): Observable<Quote> {
    return this.http.post<Quote>(`/api/v1/exchange/quotes/${quoteId}/accept`, {});
  }
}