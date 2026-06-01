const {
  calculateWealthAccumulation,
  calculateRequiredSavingsRate,
  calculateWithdrawalDuration,
  runMonteCarloSimulation,
  calculateBPJSKetenagakerjaan,
  calculatePPh21,
  calculateDepositTax
} = require('./calculator');

let passCount = 0;
let failCount = 0;

function assert(name, condition) {
  if (condition) {
    console.log(`  PASS: ${name}`);
    passCount++;
  } else {
    console.log(`  FAIL: ${name}`);
    failCount++;
  }
}

function fmtRp(n) {
  return 'Rp ' + Number(n).toLocaleString('id-ID').replace(/,/g, '.');
}

// ===========================
// Test 1: Wealth Accumulation (Indonesian scale)
// Rp 120M salary, 10% savings, 5% wage growth, 9% return, 30 years
// ===========================
console.log('\n=== Test 1 - Akumulasi Kekayaan (Skala Indonesia) ===');
const test1 = calculateWealthAccumulation({
  startingSalary: 120000000,
  savingsRate: 10,
  wageGrowthRate: 5,
  investmentReturnRate: 9,
  years: 30
});

console.log(`  Gaji awal: ${fmtRp(120000000)}, Tabungan: 10%, Kenaikan gaji: 5%, Return: 9%, 30 tahun`);
console.log(`  Total portofolio: ${fmtRp(test1.finalBalance)}`);
console.log(`  Gaji akhir: ${fmtRp(test1.finalSalary)}`);
console.log(`  Kelipatan gaji: ${test1.salaryMultiple}x`);
assert('Final balance > 0', test1.finalBalance > 0);
assert('Final salary > starting salary', test1.finalSalary > 120000000);
assert('Salary multiple > 1', parseFloat(test1.salaryMultiple) > 1);

// Validate against scaled reference: 120M/30K = 4x scale, adjusted for different rates
assert('Final balance reasonable (> 1B)', test1.finalBalance > 1000000000);

// ===========================
// Test 2: Wealth Accumulation with existing balance
// ===========================
console.log('\n=== Test 2 - Akumulasi dengan Saldo Awal ===');
const test2 = calculateWealthAccumulation({
  startingSalary: 120000000,
  savingsRate: 10,
  wageGrowthRate: 5,
  investmentReturnRate: 9,
  years: 30,
  existingBalance: 500000000
});

console.log(`  Dengan saldo awal Rp 500 juta: ${fmtRp(test2.finalBalance)}`);
assert('With existing balance > without', test2.finalBalance > test1.finalBalance);
assert('Adjusted savings rate present', test2.adjustedSavingsRate !== null);

// ===========================
// Test 3: Required savings rate for Rp 3B target
// ===========================
console.log('\n=== Test 3 - Persentase Tabungan yang Dibutuhkan ===');
const test3 = calculateRequiredSavingsRate({
  targetBalance: 3000000000,
  startingSalary: 120000000,
  wageGrowthRate: 5,
  investmentReturnRate: 9,
  years: 30
});

console.log(`  Target Rp 3M: tingkat tabungan dibutuhkan = ${test3.toFixed(1)}%`);
assert('Required rate > 0', test3 > 0);
assert('Required rate < 100', test3 < 100);

// ===========================
// Test 4: Withdrawal Duration
// ===========================
console.log('\n=== Test 4 - Durasi Penarikan ===');
const test4 = calculateWithdrawalDuration({
  initialPortfolio: test1.finalBalance,
  finalSalary: test1.finalSalary,
  withdrawalPercentage: 40,
  inflationRate: 3.5,
  investmentReturnRate: 7
});

console.log(`  Portofolio: ${fmtRp(test1.finalBalance)}, Penarikan: 40% gaji akhir`);
console.log(`  Bertahan: ${test4.sustainable ? 'Selamanya' : test4.years + ' tahun'}`);
assert('Years > 0 or sustainable', test4.years > 0 || test4.sustainable);

// ===========================
// Test 5: Monte Carlo Simulation
// ===========================
console.log('\n=== Test 5 - Simulasi Monte Carlo ===');
const test5 = runMonteCarloSimulation({
  initialPortfolio: 2000000000,
  annualContribution: 0,
  years: 25,
  withdrawalRate: 4,
  inflationRate: 3.5,
  meanReturn: 7,
  returnStdDev: 10,
  iterations: 1000
});

console.log(`  Probabilitas keberhasilan: ${test5.successRate}%`);
console.log(`  Median portofolio akhir: ${fmtRp(test5.medianFinalPortfolio)}`);
assert('Success rate between 0-100', parseFloat(test5.successRate) >= 0 && parseFloat(test5.successRate) <= 100);
assert('Median > 0', test5.medianFinalPortfolio > 0);

// ===========================
// Test 6: BPJS Ketenagakerjaan
// ===========================
console.log('\n=== Test 6 - Kalkulator BPJS Ketenagakerjaan ===');
const test6 = calculateBPJSKetenagakerjaan({
  monthlySalary: 10000000,
  years: 30,
  jhtReturnRate: 5
});

console.log(`  Gaji: Rp 10 juta/bln, 30 tahun`);
console.log(`  JHT/bln (karyawan): ${fmtRp(test6.monthlyJHTEmployee)}`);
console.log(`  JP/bln (karyawan): ${fmtRp(test6.monthlyJPEmployee)}`);
console.log(`  JHT/bln (pemberi kerja): ${fmtRp(test6.monthlyJHTEmployer)}`);
console.log(`  Saldo JHT saat pensiun: ${fmtRp(test6.jhtBalance)}`);
console.log(`  Saldo JP saat pensiun: ${fmtRp(test6.jpBalance)}`);

// JHT employee: 2% of 10M = 200K/month
assert('JHT employee 2% of salary', test6.monthlyJHTEmployee === 200000);
// JP employee: 1% of 10M = 100K/month
assert('JP employee 1% of salary', test6.monthlyJPEmployee === 100000);
// JHT employer: 3.7% of 10M = 370K/month
assert('JHT employer 3.7% of salary', test6.monthlyJHTEmployer === 370000);
// JP employer: 2% of 10M = 200K/month
assert('JP employer 2% of salary', test6.monthlyJPEmployer === 200000);
assert('JHT balance > 0', test6.jhtBalance > 0);
assert('JP balance > 0', test6.jpBalance > 0);
assert('Not capped at 10M', test6.isCapped === false);

// Test with salary above cap
const test6b = calculateBPJSKetenagakerjaan({
  monthlySalary: 20000000,
  years: 30,
  jhtReturnRate: 5
});
assert('Capped at 20M salary', test6b.isCapped === true);
assert('Capped salary equals ceiling', test6b.cappedMonthlySalary === 12113678);

// ===========================
// Test 7: PPh 21 Calculator
// ===========================
console.log('\n=== Test 7 - Estimasi PPh 21 ===');
const test7 = calculatePPh21({
  annualIncome: 120000000,
  ptkpStatus: 'TK/0'
});

console.log(`  Penghasilan: ${fmtRp(120000000)}, Status: TK/0`);
console.log(`  PTKP: ${fmtRp(test7.ptkp)}`);
console.log(`  Kena pajak: ${fmtRp(test7.taxableIncome)}`);
console.log(`  PPh 21/tahun: ${fmtRp(test7.annualTax)}`);
console.log(`  Tarif efektif: ${test7.effectiveRate}%`);
console.log(`  Take home pay/tahun: ${fmtRp(test7.takeHomePay)}`);

// PTKP TK/0 = 54M
assert('PTKP TK/0 = 54M', test7.ptkp === 54000000);
// Taxable = 120M - 54M = 66M
assert('Taxable income correct', test7.taxableIncome === 66000000);
// First 60M at 5% = 3M, remaining 6M at 15% = 900K, total = 3.9M
assert('Annual tax ~3.9M', Math.abs(test7.annualTax - 3900000) < 1000);
assert('Take home pay < gross income', test7.takeHomePay < 120000000);
assert('Bracket details present', test7.bracketDetails.length === 5);

// Test with K/3 status (highest PTKP)
const test7b = calculatePPh21({
  annualIncome: 120000000,
  ptkpStatus: 'K/3'
});
assert('PTKP K/3 = 72M', test7b.ptkp === 72000000);
assert('Lower tax with higher PTKP', test7b.annualTax < test7.annualTax);

// Test with income below PTKP (no tax)
const test7c = calculatePPh21({
  annualIncome: 50000000,
  ptkpStatus: 'TK/0'
});
assert('No tax when income < PTKP', test7c.annualTax === 0);

// ===========================
// Test 8: Deposit Tax Calculator
// ===========================
console.log('\n=== Test 8 - Kalkulator Pajak Deposito ===');
const test8 = calculateDepositTax({
  principal: 100000000,
  annualRate: 5,
  months: 12
});

console.log(`  Pokok: ${fmtRp(100000000)}, Bunga: 5%, 12 bulan`);
console.log(`  Bunga bruto: ${fmtRp(test8.grossInterest)}`);
console.log(`  Pajak (20%): ${fmtRp(test8.tax)}`);
console.log(`  Bunga bersih: ${fmtRp(test8.netInterest)}`);
console.log(`  Total setelah pajak: ${fmtRp(test8.totalAfterTax)}`);
console.log(`  Suku bunga efektif: ${test8.effectiveAnnualRate}%`);

// Gross interest: 100M * 5% * 1 = 5M
assert('Gross interest = 5M', test8.grossInterest === 5000000);
// Tax: 5M * 20% = 1M
assert('Tax = 1M', test8.tax === 1000000);
// Net: 5M - 1M = 4M
assert('Net interest = 4M', test8.netInterest === 4000000);
// Total: 100M + 4M = 104M
assert('Total after tax = 104M', test8.totalAfterTax === 104000000);
// Effective rate: 5% * 0.8 = 4%
assert('Effective rate = 4%', test8.effectiveAnnualRate === '4.00');

// ===========================
// Summary
// ===========================
console.log('\n============================');
console.log(`Hasil: ${passCount} PASS, ${failCount} FAIL`);
console.log('============================');

if (failCount > 0) {
  process.exit(1);
}
