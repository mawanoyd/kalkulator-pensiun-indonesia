/**
 * Retirement Calculator Engine
 * Based on Gummy-Stuff retirement planning methodology
 * https://www.financialwisdomforum.org/gummy-stuff/
 */

/**
 * Wealth Accumulation Calculator
 * Final Balance = fA(yn - xn) / (y - x)
 */
function calculateWealthAccumulation({
  startingSalary,
  savingsRate,
  wageGrowthRate,
  investmentReturnRate,
  years,
  existingBalance = 0
}) {
  const f = savingsRate / 100;
  const A = startingSalary;
  const x = 1 + wageGrowthRate / 100;
  const y = 1 + investmentReturnRate / 100;
  const n = years;

  let finalBalance;
  if (Math.abs(y - x) < 0.0001) {
    // Edge case: when return rate equals wage growth rate
    finalBalance = f * A * n * Math.pow(x, n - 1);
  } else {
    finalBalance = f * A * (Math.pow(y, n) - Math.pow(x, n)) / (y - x);
  }

  // Add growth on existing balance
  const existingGrowth = existingBalance * Math.pow(y, n);
  finalBalance += existingGrowth;

  // Calculate adjusted savings rate if existing balance is present
  const K = existingBalance / A;
  let adjustedSavingsRate = null;
  if (existingBalance > 0) {
    const fx = f + K * (y - x) / (1 - Math.pow(x / y, n));
    adjustedSavingsRate = fx * 100;
  }

  const finalSalary = A * Math.pow(x, n);
  const salaryMultiple = finalBalance / finalSalary;

  return {
    finalBalance: Math.round(finalBalance),
    finalSalary: Math.round(finalSalary),
    totalContributions: Math.round(f * A * (Math.pow(x, n) - 1) / (x - 1)),
    investmentGrowth: Math.round(finalBalance - existingGrowth - (f * A * (Math.pow(x, n) - 1) / (x - 1))),
    existingBalanceGrowth: Math.round(existingGrowth),
    salaryMultiple: salaryMultiple.toFixed(2),
    adjustedSavingsRate: adjustedSavingsRate ? adjustedSavingsRate.toFixed(2) : null
  };
}

/**
 * Calculate required savings rate for a target retirement balance
 */
function calculateRequiredSavingsRate({
  targetBalance,
  startingSalary,
  wageGrowthRate,
  investmentReturnRate,
  years,
  existingBalance = 0
}) {
  const A = startingSalary;
  const x = 1 + wageGrowthRate / 100;
  const y = 1 + investmentReturnRate / 100;
  const n = years;

  const existingGrowth = existingBalance * Math.pow(y, n);
  const remainingTarget = targetBalance - existingGrowth;

  if (Math.abs(y - x) < 0.0001) {
    const f = remainingTarget / (n * Math.pow(x, n - 1) * A);
    return Math.max(0, f * 100);
  }

  const f = remainingTarget * (y - x) / (A * (Math.pow(y, n) - Math.pow(x, n)));
  return Math.max(0, f * 100);
}

/**
 * Withdrawal Duration Calculator
 * How many years will the portfolio last given withdrawal rate and inflation?
 */
function calculateWithdrawalDuration({
  initialPortfolio,
  finalSalary,
  withdrawalPercentage,
  inflationRate,
  investmentReturnRate
}) {
  const portfolio = initialPortfolio;
  const initialWithdrawal = finalSalary * (withdrawalPercentage / 100);
  const x = 1 + inflationRate / 100;
  const y = 1 + investmentReturnRate / 100;

  // Check for infinite sustainability
  if (investmentReturnRate > inflationRate && portfolio * (y - x) >= initialWithdrawal * x) {
    return {
      years: Infinity,
      sustainable: true,
      maxWithdrawalRate: ((portfolio * (y - x) / x) / finalSalary * 100).toFixed(2)
    };
  }

  // Calculate years until depletion using logarithm
  // For inflation-adjusted withdrawals: portfolio = W * (1 - r^m) / (1 - r) * (1/y)
  // where r = x/y, W = initial withdrawal
  // Solving: m = log(1 - portfolio*(y-x)/(W*y)) / log(r)
  const ratio = x / y;
  if (ratio >= 1) {
    return { years: 0, sustainable: false, maxWithdrawalRate: '0.00' };
  }

  const term = 1 - (portfolio * (y - x)) / (initialWithdrawal * y);
  if (term <= 0) {
    return { years: Infinity, sustainable: true, maxWithdrawalRate: ((initialWithdrawal / finalSalary) * 100).toFixed(2) };
  }

  const m = Math.log(term) / Math.log(ratio);

  return {
    years: Math.round(m * 10) / 10,
    sustainable: false,
    maxWithdrawalRate: null
  };
}

/**
 * Safe Withdrawal Rate Calculator
 * What withdrawal rate ensures portfolio lasts N years?
 */
function calculateSafeWithdrawalRate({
  initialPortfolio,
  years,
  inflationRate,
  investmentReturnRate
}) {
  const x = 1 + inflationRate / 100;
  const y = 1 + investmentReturnRate / 100;
  const ratio = x / y;

  if (investmentReturnRate <= inflationRate) {
    // Portfolio will always deplete; calculate max initial withdrawal
    const maxWithdrawal = initialPortfolio * (1 - ratio);
    return {
      safeRate: 0,
      maxFirstYearWithdrawal: Math.round(maxWithdrawal),
      sustainable: false
    };
  }

  // Safe withdrawal rate for N years
  const safeWithdrawalFactor = (1 - Math.pow(ratio, years)) * y / (y - x);
  const safeWithdrawal = initialPortfolio / safeWithdrawalFactor;

  return {
    safeRate: 0, // Will be calculated relative to salary in UI
    maxFirstYearWithdrawal: Math.round(safeWithdrawal),
    sustainable: years === Infinity,
    safeWithdrawalPercentage: (safeWithdrawal / initialPortfolio * 100).toFixed(2)
  };
}

/**
 * Monte Carlo Simulation
 * Run thousands of random scenarios to estimate probability of success
 */
function runMonteCarloSimulation({
  initialPortfolio,
  annualContribution,
  years,
  withdrawalRate,
  inflationRate,
  meanReturn,
  returnStdDev,
  iterations = 1000
}) {
  let successCount = 0;
  const results = [];

  for (let i = 0; i < iterations; i++) {
    let portfolio = initialPortfolio;
    let survived = true;

    for (let year = 1; year <= years; year++) {
      // Random return using normal distribution (Box-Muller transform)
      const u1 = Math.random();
      const u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const yearlyReturn = meanReturn / 100 + z * (returnStdDev / 100);

      // Apply return
      portfolio *= (1 + yearlyReturn);

      // Add contribution (if still in accumulation phase)
      if (annualContribution > 0) {
        portfolio += annualContribution;
      }

      // Subtract withdrawal (inflation-adjusted)
      const withdrawal = initialPortfolio * (withdrawalRate / 100) * Math.pow(1 + inflationRate / 100, year - 1);
      portfolio -= withdrawal;

      if (portfolio <= 0) {
        survived = false;
        break;
      }
    }

    if (survived) successCount++;
    results.push(portfolio);
  }

  const successRate = (successCount / iterations * 100);

  // Calculate statistics of final portfolio values
  const sorted = results.filter(r => r > 0).sort((a, b) => a - b);
  const median = sorted.length > 0 ? sorted[Math.floor(sorted.length / 2)] : 0;
  const p10 = sorted.length > 0 ? sorted[Math.floor(sorted.length * 0.1)] : 0;
  const p90 = sorted.length > 0 ? sorted[Math.floor(sorted.length * 0.9)] : 0;

  return {
    successRate: successRate.toFixed(1),
    iterations,
    medianFinalPortfolio: Math.round(median),
    p10FinalPortfolio: Math.round(p10),
    p90FinalPortfolio: Math.round(p90),
    worstCase: Math.round(Math.min(...results)),
    bestCase: Math.round(Math.max(...results))
  };
}

/**
 * Asset Allocation Comparison
 * Compare success rates across different portfolio allocations
 */
function compareAllocations({
  initialPortfolio,
  annualContribution,
  years,
  withdrawalRate,
  inflationRate,
  allocations,
  iterations = 1000
}) {
  return allocations.map(alloc => {
    const simulation = runMonteCarloSimulation({
      initialPortfolio,
      annualContribution,
      years,
      withdrawalRate,
      inflationRate,
      meanReturn: alloc.expectedReturn,
      returnStdDev: alloc.stdDev,
      iterations
    });

    return {
      name: alloc.name,
      allocation: alloc.allocation,
      ...simulation
    };
  });
}

/**
 * Future Value with Inflation
 * What is today's dollars worth in the future?
 */
function calculateFutureValue({
  presentValue,
  inflationRate,
  years
}) {
  return presentValue * Math.pow(1 + inflationRate / 100, years);
}

/**
 * Present Value (discounted)
 * What is a future amount worth today?
 */
function calculatePresentValue({
  futureValue,
  inflationRate,
  years
}) {
  return futureValue / Math.pow(1 + inflationRate / 100, years);
}

/**
 * Year-by-Year Projection
 * Returns an array of yearly balances for charting
 */
function generateYearlyProjection({
  startingSalary,
  savingsRate,
  wageGrowthRate,
  investmentReturnRate,
  years,
  existingBalance = 0,
  retirementYears = 0,
  withdrawalRate = 0,
  inflationRate = 0
}) {
  const projection = [];
  let portfolio = existingBalance;
  let salary = startingSalary;
  const f = savingsRate / 100;
  const x = 1 + wageGrowthRate / 100;
  const y = 1 + investmentReturnRate / 100;

  // Accumulation phase
  for (let year = 1; year <= years; year++) {
    const contribution = salary * f;
    portfolio = portfolio * y + contribution;
    salary = salary * x;

    projection.push({
      year,
      phase: 'accumulation',
      salary: Math.round(salary),
      contribution: Math.round(contribution),
      portfolio: Math.round(portfolio),
      age: null
    });
  }

  // Retirement/withdrawal phase
  if (retirementYears > 0 && withdrawalRate > 0) {
    const finalSalary = salary;
    const initialWithdrawal = finalSalary * (withdrawalRate / 100);

    for (let year = 1; year <= retirementYears; year++) {
      const withdrawal = initialWithdrawal * Math.pow(1 + inflationRate / 100, year - 1);
      portfolio = portfolio * y - withdrawal;

      projection.push({
        year: years + year,
        phase: portfolio > 0 ? 'withdrawal' : 'depleted',
        salary: 0,
        contribution: 0,
        withdrawal: Math.round(withdrawal),
        portfolio: Math.round(Math.max(0, portfolio)),
        age: null
      });

      if (portfolio <= 0) break;
    }
  }

  return projection;
}

/**
 * BPJS Ketenagakerjaan Contribution Calculator
 * Based on UU No. 24 Tahun 2011 about BPJS
 * Employee: JHT 2%, JP 1%
 * Employer: JHT 3.7%, JP 2%, JKK ~0.24-1.74%, JK 0.3%
 * BPJS salary cap: Rp 12,113,678/month (2024)
 */
function calculateBPJSKetenagakerjaan({
  monthlySalary,
  years,
  jhtReturnRate = 5,
  salaryCap = 12113678
}) {
  const cappedSalary = Math.min(monthlySalary, salaryCap);
  const annualSalary = cappedSalary * 12;

  const jhtEmployeeRate = 0.02;
  const jhtEmployerRate = 0.037;
  const jpEmployeeRate = 0.01;
  const jpEmployerRate = 0.02;
  const jkkRate = 0.0024;
  const jkRate = 0.003;

  const y = 1 + jhtReturnRate / 100;
  let jhtBalance = 0;
  let jpBalance = 0;
  const yearlyProjection = [];

  for (let year = 1; year <= years; year++) {
    const jhtContribution = annualSalary * (jhtEmployeeRate + jhtEmployerRate);
    const jpContribution = annualSalary * (jpEmployeeRate + jpEmployerRate);

    jhtBalance = jhtBalance * y + jhtContribution;
    jpBalance += jpContribution;

    yearlyProjection.push({
      year,
      jhtContribution: Math.round(jhtContribution),
      jpContribution: Math.round(jpContribution),
      jhtBalance: Math.round(jhtBalance),
      jpBalance: Math.round(jpBalance)
    });
  }

  return {
    cappedMonthlySalary: Math.round(cappedSalary),
    isCapped: monthlySalary > salaryCap,
    jhtBalance: Math.round(jhtBalance),
    jpBalance: Math.round(jpBalance),
    totalEmployeeJHT: Math.round(annualSalary * jhtEmployeeRate * years),
    totalEmployeeJP: Math.round(annualSalary * jpEmployeeRate * years),
    totalEmployerJHT: Math.round(annualSalary * jhtEmployerRate * years),
    totalEmployerJP: Math.round(annualSalary * jpEmployerRate * years),
    totalEmployerOther: Math.round(annualSalary * (jkkRate + jkRate) * years),
    monthlyJHTEmployee: Math.round(cappedSalary * jhtEmployeeRate),
    monthlyJPEmployee: Math.round(cappedSalary * jpEmployeeRate),
    monthlyJHTEmployer: Math.round(cappedSalary * jhtEmployerRate),
    monthlyJPEmployer: Math.round(cappedSalary * jpEmployerRate),
    monthlyJKK: Math.round(cappedSalary * jkkRate),
    monthlyJK: Math.round(cappedSalary * jkRate),
    yearlyProjection
  };
}

/**
 * Simplified PPh 21 Calculator (annual)
 * Based on UU HPP tax brackets (2024)
 * PTKP values per status
 */
function calculatePPh21({
  annualIncome,
  ptkpStatus = 'TK/0'
}) {
  const ptkpValues = {
    'TK/0': 54000000,
    'TK/1': 58500000,
    'TK/2': 63000000,
    'TK/3': 67500000,
    'K/0': 58500000,
    'K/1': 63000000,
    'K/2': 67500000,
    'K/3': 72000000
  };

  const ptkp = ptkpValues[ptkpStatus] || 54000000;
  const taxableIncome = Math.max(0, annualIncome - ptkp);

  const brackets = [
    { limit: 60000000, rate: 0.05 },
    { limit: 250000000, rate: 0.15 },
    { limit: 500000000, rate: 0.25 },
    { limit: 5000000000, rate: 0.30 },
    { limit: Infinity, rate: 0.35 }
  ];

  let tax = 0;
  let remaining = taxableIncome;
  let prevLimit = 0;
  const bracketDetails = [];

  for (const bracket of brackets) {
    const bracketRange = bracket.limit === Infinity ? `${formatIDR(prevLimit)}+` : `${formatIDR(prevLimit)} - ${formatIDR(bracket.limit)}`;
    const taxableInBracket = Math.min(remaining, bracket.limit - prevLimit);
    if (taxableInBracket <= 0) {
      bracketDetails.push({ range: bracketRange, rate: (bracket.rate * 100) + '%', taxable: 0, tax: 0 });
      continue;
    }
    const bracketTax = taxableInBracket * bracket.rate;
    tax += bracketTax;
    bracketDetails.push({ range: bracketRange, rate: (bracket.rate * 100) + '%', taxable: Math.round(taxableInBracket), tax: Math.round(bracketTax) });
    remaining -= taxableInBracket;
    prevLimit = bracket.limit;
  }

  return {
    ptkp,
    ptkpStatus,
    grossIncome: Math.round(annualIncome),
    taxableIncome: Math.round(taxableIncome),
    annualTax: Math.round(tax),
    monthlyTax: Math.round(tax / 12),
    effectiveRate: annualIncome > 0 ? ((tax / annualIncome) * 100).toFixed(2) : '0.00',
    takeHomePay: Math.round(annualIncome - tax),
    monthlyTakeHome: Math.round((annualIncome - tax) / 12),
    bracketDetails
  };
}

/**
 * Final tax on deposits (20% per Indonesian tax law)
 */
function calculateDepositTax({
  principal,
  annualRate,
  months
}) {
  const grossInterest = principal * (annualRate / 100) * (months / 12);
  const tax = grossInterest * 0.20;
  return {
    principal: Math.round(principal),
    grossInterest: Math.round(grossInterest),
    tax: Math.round(tax),
    netInterest: Math.round(grossInterest - tax),
    totalAfterTax: Math.round(principal + grossInterest - tax),
    effectiveAnnualRate: ((annualRate * 0.8)).toFixed(2)
  };
}

// Helper for IDR formatting in bracket details
function formatIDR(n) {
  if (n >= 1000000000) return (n / 1000000000).toFixed(1).replace('.', ',') + ' M';
  if (n >= 1000000) return (n / 1000000).toFixed(0) + ' jt';
  return Number(n).toLocaleString('id-ID').replace(/,/g, '.');
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    calculateWealthAccumulation,
    calculateRequiredSavingsRate,
    calculateWithdrawalDuration,
    calculateSafeWithdrawalRate,
    runMonteCarloSimulation,
    compareAllocations,
    calculateFutureValue,
    calculatePresentValue,
    generateYearlyProjection,
    calculateBPJSKetenagakerjaan,
    calculatePPh21,
    calculateDepositTax
  };
}
