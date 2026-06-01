// Tab navigation
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
  });
});

// Utility: format currency in Indonesian Rupiah
function fmtRp(n) {
  if (n === Infinity || n === -Infinity) return 'Tak Terbatas';
  if (n === null || n === undefined || isNaN(n)) return '-';
  return 'Rp ' + Number(n).toLocaleString('id-ID').replace(/,/g, '.');
}

// ===========================
// Wealth Accumulation
// ===========================
document.getElementById('accumulation-form').addEventListener('submit', e => {
  e.preventDefault();
  const result = calculateWealthAccumulation({
    startingSalary: parseFloat(document.getElementById('starting-salary').value),
    savingsRate: parseFloat(document.getElementById('savings-rate').value),
    wageGrowthRate: parseFloat(document.getElementById('wage-growth').value),
    investmentReturnRate: parseFloat(document.getElementById('investment-return').value),
    years: parseInt(document.getElementById('working-years').value),
    existingBalance: parseFloat(document.getElementById('existing-balance').value) || 0
  });

  document.getElementById('final-balance').textContent = fmtRp(result.finalBalance);
  document.getElementById('final-salary').textContent = fmtRp(result.finalSalary);
  document.getElementById('total-contributions').textContent = fmtRp(result.totalContributions);
  document.getElementById('investment-growth').textContent = fmtRp(result.investmentGrowth);
  document.getElementById('salary-multiple').textContent = result.salaryMultiple + 'x';

  const adjRow = document.getElementById('adjusted-rate-row');
  if (result.adjustedSavingsRate) {
    adjRow.style.display = 'flex';
    document.getElementById('adjusted-rate').textContent = result.adjustedSavingsRate + '%';
  } else {
    adjRow.style.display = 'none';
  }

  // Auto-fill withdrawal form
  document.getElementById('final-salary-wd').value = result.finalSalary;
  document.getElementById('retirement-portfolio').value = result.finalBalance;
});

// Reverse calculation: find required savings rate
document.getElementById('calc-required-rate').addEventListener('click', () => {
  const target = parseFloat(document.getElementById('target-balance').value);
  const rate = calculateRequiredSavingsRate({
    targetBalance: target,
    startingSalary: parseFloat(document.getElementById('starting-salary').value),
    wageGrowthRate: parseFloat(document.getElementById('wage-growth').value),
    investmentReturnRate: parseFloat(document.getElementById('investment-return').value),
    years: parseInt(document.getElementById('working-years').value),
    existingBalance: parseFloat(document.getElementById('existing-balance').value) || 0
  });
  document.getElementById('required-rate').textContent = rate.toFixed(1) + '%';
  document.getElementById('savings-rate').value = rate.toFixed(1);
});

// ===========================
// Withdrawal Plan
// ===========================
document.getElementById('withdrawal-form').addEventListener('submit', e => {
  e.preventDefault();
  const result = calculateWithdrawalDuration({
    initialPortfolio: parseFloat(document.getElementById('retirement-portfolio').value),
    finalSalary: parseFloat(document.getElementById('final-salary-wd').value),
    withdrawalPercentage: parseFloat(document.getElementById('withdrawal-pct').value),
    inflationRate: parseFloat(document.getElementById('wd-inflation').value),
    investmentReturnRate: parseFloat(document.getElementById('wd-return').value)
  });

  const wdYears = document.getElementById('wd-years');
  wdYears.textContent = result.sustainable ? 'Selamanya (berkelanjutan)' : result.years + ' tahun';
  wdYears.className = 'value ' + (result.sustainable ? 'success' : 'danger');

  document.getElementById('wd-sustainable').textContent = result.sustainable ? 'Ya' : 'Tidak';
  document.getElementById('wd-sustainable').className = 'value ' + (result.sustainable ? 'success' : 'danger');

  const wdAmount = parseFloat(document.getElementById('final-salary-wd').value) * parseFloat(document.getElementById('withdrawal-pct').value) / 100;
  document.getElementById('wd-amount').textContent = fmtRp(wdAmount);
  document.getElementById('wd-max-rate').textContent = result.maxWithdrawalRate ? result.maxWithdrawalRate + '%' : 'N/A';
});

// Safe withdrawal rate
document.getElementById('calc-safe-rate').addEventListener('click', () => {
  const result = calculateSafeWithdrawalRate({
    initialPortfolio: parseFloat(document.getElementById('retirement-portfolio').value),
    years: parseInt(document.getElementById('safe-years').value),
    inflationRate: parseFloat(document.getElementById('wd-inflation').value),
    investmentReturnRate: parseFloat(document.getElementById('wd-return').value)
  });

  document.getElementById('safe-rate-result').textContent = result.safeWithdrawalPercentage + '%';
  document.getElementById('safe-amount-result').textContent = fmtRp(result.maxFirstYearWithdrawal);
});

// ===========================
// Monte Carlo
// ===========================
document.getElementById('montecarlo-form').addEventListener('submit', e => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  btn.textContent = 'Menjalankan...';
  btn.disabled = true;

  setTimeout(() => {
    const result = runMonteCarloSimulation({
      initialPortfolio: parseFloat(document.getElementById('mc-portfolio').value),
      annualContribution: parseFloat(document.getElementById('mc-contribution').value) || 0,
      years: parseInt(document.getElementById('mc-years').value),
      withdrawalRate: parseFloat(document.getElementById('mc-withdrawal').value),
      inflationRate: parseFloat(document.getElementById('mc-inflation').value),
      meanReturn: parseFloat(document.getElementById('mc-return').value),
      returnStdDev: parseFloat(document.getElementById('mc-stddev').value),
      iterations: parseInt(document.getElementById('mc-iterations').value)
    });

    const successEl = document.getElementById('mc-success-rate');
    const rate = parseFloat(result.successRate);
    successEl.textContent = result.successRate + '%';
    successEl.className = 'value ' + (rate >= 80 ? 'success' : rate >= 60 ? 'warning' : 'danger');

    document.getElementById('mc-iterations-result').textContent = parseInt(result.iterations).toLocaleString('id-ID').replace(/,/g, '.');
    document.getElementById('mc-median').textContent = fmtRp(result.medianFinalPortfolio);
    document.getElementById('mc-p10').textContent = fmtRp(result.p10FinalPortfolio);
    document.getElementById('mc-p90').textContent = fmtRp(result.p90FinalPortfolio);
    document.getElementById('mc-worst').textContent = fmtRp(result.worstCase);
    document.getElementById('mc-best').textContent = fmtRp(result.bestCase);

    btn.textContent = 'Jalankan Simulasi';
    btn.disabled = false;
  }, 50);
});

// ===========================
// Indonesian Instruments (Tab 4)
// ===========================

// BPJS Ketenagakerjaan Calculator
document.getElementById('bpjs-form').addEventListener('submit', e => {
  e.preventDefault();
  const result = calculateBPJSKetenagakerjaan({
    monthlySalary: parseFloat(document.getElementById('bpjs-salary').value),
    years: parseInt(document.getElementById('bpjs-years').value),
    jhtReturnRate: parseFloat(document.getElementById('bpjs-return').value)
  });

  document.getElementById('bpjs-jht-emp').textContent = fmtRp(result.monthlyJHTEmployee);
  document.getElementById('bpjs-jp-emp').textContent = fmtRp(result.monthlyJPEmployee);
  document.getElementById('bpjs-jht-er').textContent = fmtRp(result.monthlyJHTEmployer);
  document.getElementById('bpjs-jp-er').textContent = fmtRp(result.monthlyJPEmployer);
  document.getElementById('bpjs-jht-balance').textContent = fmtRp(result.jhtBalance);
  document.getElementById('bpjs-jp-balance').textContent = fmtRp(result.jpBalance);

  const cappedRow = document.getElementById('bpjs-capped-row');
  if (result.isCapped) {
    cappedRow.style.display = 'flex';
    document.getElementById('bpjs-capped').textContent = fmtRp(result.cappedMonthlySalary) + '/bln';
  } else {
    cappedRow.style.display = 'none';
  }
});

// PPh 21 Calculator
document.getElementById('pph-form').addEventListener('submit', e => {
  e.preventDefault();
  const result = calculatePPh21({
    annualIncome: parseFloat(document.getElementById('pph-income').value),
    ptkpStatus: document.getElementById('pph-status').value
  });

  document.getElementById('pph-ptkp').textContent = fmtRp(result.ptkp);
  document.getElementById('pph-taxable').textContent = fmtRp(result.taxableIncome);
  document.getElementById('pph-annual').textContent = fmtRp(result.annualTax);
  document.getElementById('pph-monthly').textContent = fmtRp(result.monthlyTax);
  document.getElementById('pph-effective').textContent = result.effectiveRate + '%';
  document.getElementById('pph-takehome').textContent = fmtRp(result.takeHomePay);
  document.getElementById('pph-takehome-monthly').textContent = fmtRp(result.monthlyTakeHome);

  // Bracket details table
  const tbody = document.getElementById('pph-bracket-tbody');
  tbody.innerHTML = result.bracketDetails.map(b => `
    <tr>
      <td>${b.range}</td>
      <td>${b.rate}</td>
      <td>${b.taxable > 0 ? fmtRp(b.taxable) : '-'}</td>
      <td>${b.tax > 0 ? fmtRp(b.tax) : '-'}</td>
    </tr>
  `).join('');
});

// Deposit Tax Calculator
document.getElementById('deposit-form').addEventListener('submit', e => {
  e.preventDefault();
  const result = calculateDepositTax({
    principal: parseFloat(document.getElementById('deposit-principal').value),
    annualRate: parseFloat(document.getElementById('deposit-rate').value),
    months: parseInt(document.getElementById('deposit-months').value)
  });

  document.getElementById('deposit-gross').textContent = fmtRp(result.grossInterest);
  document.getElementById('deposit-tax').textContent = fmtRp(result.tax);
  document.getElementById('deposit-net').textContent = fmtRp(result.netInterest);
  document.getElementById('deposit-total').textContent = fmtRp(result.totalAfterTax);
  document.getElementById('deposit-effective').textContent = result.effectiveAnnualRate + '%';
});

// Asset Allocation Comparison (Indonesian profiles)
const predefinedAllocations = [
  { name: 'Konservatif', allocation: '20% Saham / 80% SBN + Deposito', expectedReturn: 6.5, stdDev: 4 },
  { name: 'Moderat', allocation: '50% Saham / 50% SBN', expectedReturn: 8, stdDev: 7 },
  { name: 'Pertumbuhan', allocation: '70% Saham / 30% SBN', expectedReturn: 9.5, stdDev: 10 },
  { name: 'Agresif', allocation: '100% Saham (IHSG)', expectedReturn: 10, stdDev: 14 },
  { name: 'Dana Pensiun', allocation: 'Mix Dana Pensiun + Reksa Dana', expectedReturn: 7.5, stdDev: 6 },
  { name: 'BPJS + Reksa Dana', allocation: 'BPJS JHT + Reksa Dana Pasar Uang', expectedReturn: 6, stdDev: 3 }
];

document.getElementById('allocation-form').addEventListener('submit', e => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  btn.textContent = 'Membandingkan...';
  btn.disabled = true;

  setTimeout(() => {
    const results = compareAllocations({
      initialPortfolio: parseFloat(document.getElementById('alloc-portfolio').value),
      annualContribution: 0,
      years: parseInt(document.getElementById('alloc-years').value),
      withdrawalRate: parseFloat(document.getElementById('alloc-withdrawal').value),
      inflationRate: parseFloat(document.getElementById('alloc-inflation').value),
      allocations: predefinedAllocations,
      iterations: parseInt(document.getElementById('alloc-iterations').value)
    });

    const tbody = document.getElementById('allocation-tbody');
    tbody.innerHTML = results.map(r => {
      const ref = predefinedAllocations.find(a => a.name === r.name);
      return `
      <tr>
        <td><strong>${r.name}</strong><br><small>${r.allocation}</small></td>
        <td>${ref.expectedReturn}%</td>
        <td>${ref.stdDev}%</td>
        <td class="${parseFloat(r.successRate) >= 80 ? 'success' : parseFloat(r.successRate) >= 60 ? 'warning' : 'danger'}">${r.successRate}%</td>
        <td>${fmtRp(r.medianFinalPortfolio)}</td>
      </tr>
    `}).join('');

    btn.textContent = 'Bandingkan Alokasi';
    btn.disabled = false;
  }, 50);
});

// ===========================
// Yearly Projection Chart
// ===========================
let projectionChart = null;

document.getElementById('projection-form').addEventListener('submit', e => {
  e.preventDefault();

  const data = generateYearlyProjection({
    startingSalary: parseFloat(document.getElementById('proj-salary').value),
    savingsRate: parseFloat(document.getElementById('proj-savings').value),
    wageGrowthRate: parseFloat(document.getElementById('proj-wage').value),
    investmentReturnRate: parseFloat(document.getElementById('proj-return').value),
    years: parseInt(document.getElementById('proj-years').value),
    existingBalance: parseFloat(document.getElementById('proj-existing').value) || 0,
    retirementYears: parseInt(document.getElementById('proj-retire-years').value),
    withdrawalRate: parseFloat(document.getElementById('proj-wd-rate').value),
    inflationRate: parseFloat(document.getElementById('proj-inflation').value)
  });

  const labels = data.map(d => 'Tahun ' + d.year);
  const portfolioData = data.map(d => d.portfolio);
  const contributionData = data.map(d => d.contribution || 0);
  const withdrawalData = data.map(d => d.withdrawal || 0);

  if (projectionChart) {
    projectionChart.destroy();
  }

  const ctx = document.getElementById('projection-chart').getContext('2d');
  projectionChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Saldo Portofolio',
          data: portfolioData,
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37, 99, 235, 0.1)',
          fill: true,
          tension: 0.1,
          pointRadius: 2
        },
        {
          label: 'Kontribusi Tahunan',
          data: contributionData,
          borderColor: '#059669',
          backgroundColor: 'rgba(5, 150, 105, 0.1)',
          fill: true,
          tension: 0.1,
          pointRadius: 1
        },
        {
          label: 'Penarikan Tahunan',
          data: withdrawalData,
          borderColor: '#dc2626',
          backgroundColor: 'rgba(220, 38, 38, 0.1)',
          fill: true,
          tension: 0.1,
          pointRadius: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        tooltip: {
          callbacks: {
            label: ctx => ctx.dataset.label + ': ' + fmtRp(ctx.parsed.y)
          }
        }
      },
      scales: {
        y: {
          ticks: {
            callback: v => {
              if (v >= 1000000000) return 'Rp ' + (v / 1000000000).toFixed(1).replace('.', ',') + ' M';
              if (v >= 1000000) return 'Rp ' + (v / 1000000).toFixed(0) + ' jt';
              return fmtRp(v);
            }
          }
        }
      }
    }
  });
});

// Auto-run accumulation on load
document.getElementById('accumulation-form').dispatchEvent(new Event('submit'));
