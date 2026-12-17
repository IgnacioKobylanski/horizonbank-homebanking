const TYPE_LABELS: Record<string, string> = {
  DEPOSIT: 'Depósito',
  TRANSFER: 'Transferencia',
};

export function movementTitle(type: string, direction: 'DEBIT' | 'CREDIT'): string {
  const label = TYPE_LABELS[type] ?? type;
  if (type === 'TRANSFER') {
    return `${label} ${direction === 'CREDIT' ? 'recibida' : 'enviada'}`;
  }
  return label;
}

export function movementDetail(type: string, description: string | null): string | null {
  return type === 'TRANSFER' && description && description !== 'Transfer' ? description : null;
}