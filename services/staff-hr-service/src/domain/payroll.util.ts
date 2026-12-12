export function computeNetSalaryPaise(params: {
  basicPaise: number;
  hraPaise: number;
  allowancesPaise: number;
  deductionsPaise: number;
}) {
  const grossPaise = params.basicPaise + params.hraPaise + params.allowancesPaise;
  const netPaise = Math.max(0, grossPaise - params.deductionsPaise);
  return { grossPaise, deductPaise: params.deductionsPaise, netPaise };
}
