# PRD: Retirement Plan Calculator & Planner

## Background

Retirement planning requires rigorous mathematical modeling of wealth accumulation, withdrawal strategies, and probability-based outcome testing. This tool implements the comprehensive retirement framework from the Financial Wisdom Forum's Gummy-Stuff methodology, providing both deterministic and stochastic (Monte Carlo) analysis.

## Goal

Build a deployable web application that helps users:
1. Calculate required savings rates for retirement goals
2. Model wealth accumulation over working years
3. Determine safe withdrawal rates and portfolio longevity
4. Run Monte Carlo simulations using historical return ranges
5. Compare asset allocation strategies

## Target Users

- Individuals planning for retirement (ages 25-60)
- Financial advisors needing quick scenario modeling
- Anyone wanting data-driven retirement readiness assessment

## User Scenarios

### Scenario 1: "How much do I need to save?"
User inputs current age, retirement age, current salary, expected inflation, and desired retirement income. App calculates required savings rate and final portfolio value.

### Scenario 2: "Will my money last?"
User inputs retirement portfolio size, withdrawal rate, expected returns, and inflation. App calculates years until depletion or confirms infinite sustainability.

### Scenario 3: "What's my probability of success?"
User runs Monte Carlo simulation with their parameters across thousands of random market scenarios to get a probability-of-success percentage.

### Scenario 4: "Which asset allocation is best?"
User compares different stock/bond allocations and sees how diversification impacts success probability.

## Scope

### In Scope
- Wealth accumulation calculator (deterministic)
- Withdrawal duration calculator
- Safe withdrawal rate analyzer
- Monte Carlo probability simulator
- Asset allocation comparison tool
- Responsive web UI
- Docker-based deployment

### Non-Goals
- Real-time market data integration
- Personalized financial advice
- Tax optimization strategies
- Social Security / pension integration
- Multi-currency support

## Mathematical Models

### Wealth Accumulation
```
Final Balance = fA(yn - xn) / (y - x)
```
Where:
- f = savings rate (% of salary)
- A = starting salary
- x = 1 + wage growth rate
- y = 1 + investment return rate
- n = years of work

### Capitalized Balance Adjustment
```
f* = f + K(y-x) / (1 - (x/y)^n)
```
Where K = existing wealth / starting salary

### Withdrawal Duration (years until depletion)
Solve for m where:
```
Withdrawal stream PV = Portfolio balance
```
Using logarithms to isolate m.

### Infinite Sustainability Condition
When the ratio of (1+inflation)/(1+return) = 1, portfolio lasts forever.

### Monte Carlo Simulation
- Random sampling from historical return distributions
- Configurable iterations (1000-10000)
- Tracks success rate (portfolio survives target years)

## Key Formulas Reference

| Formula | Purpose |
|---------|---------|
| Future Cost = Present Cost × (1 + inflation)^years | Inflation adjustment |
| Target Capital = Future Expenses / Withdrawal Rate | Nest egg target |
| x = 1 + wage_growth, y = 1 + return_rate | Multiplier definitions |
| u = x^years, v = y^years | Exponentiated terms |

## Acceptance Criteria

1. Deterministic calculations match reference examples:
   - $30K salary, 10% savings, 4% wage growth, 8% return, 30 years → ~$511,444
   - 40% final salary withdrawal, 3% inflation → ~23 years depletion
2. Monte Carlo simulation runs 1000+ iterations in <5 seconds
3. All inputs validated with sensible defaults
4. UI responsive on mobile and desktop
5. Docker container builds and runs with `docker-compose up`

## Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Historical return data may not predict future | Clearly label Monte Carlo as illustrative, not predictive |
| Users may treat as financial advice | Add disclaimer that this is educational tool only |
| Complex math may confuse users | Provide tooltips, examples, and guided inputs |
| Browser performance for large simulations | Cap iterations at 10,000, use Web Workers if needed |

## Rollout

1. Local development → Docker packaging → Deploy to any container host
2. No external dependencies (all calculations client-side or self-contained)

## Data & Events

- No user data persistence required (stateless calculator)
- Optional: future enhancement to save plans to local storage
