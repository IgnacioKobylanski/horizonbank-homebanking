const TYPE_LABELS: Record<string, string> = {
  DEPOSIT: 'Depósito',
  TRANSFER: 'Transferencia',
  EXCHANGE: 'Cambio de moneda',
};

export function movementTitle(type: string, direction: 'DEBIT' | 'CREDIT'): string {
  const label = TYPE_LABELS[type] ?? type;
  if (type === 'TRANSFER') {
    return `${label} ${direction === 'CREDIT' ? 'recibida' : 'enviada'}`;
  }
  return label;
}

export function movementDetail(type: string, description: string | null): string | null {
  if (!description) {
    return null;
  }
  if (type === 'TRANSFER') {
    return description !== 'Transfer' ? description : null;
  }
  return type === 'EXCHANGE' ? description : null;
}