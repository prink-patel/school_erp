export function computeLedgerBalance(params: {
  grossPaise: number;
  concessionPaise: number;
  lateFeePaise: number;
  paidPaise: number;
}) {
  const netPayablePaise = Math.max(
    0,
    params.grossPaise - params.concessionPaise + params.lateFeePaise,
  );
  const outstandingPaise = Math.max(0, netPayablePaise - params.paidPaise);
  const status =
    outstandingPaise === 0 ? 'PAID' : params.paidPaise > 0 ? 'PARTIAL' : 'DUE';

  return { netPayablePaise, outstandingPaise, status } as const;
}
