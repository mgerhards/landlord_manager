/**
 * Break-even maths for a rented property (before taxes).
 *
 * All percentages are plain numbers (4.5 means 4.5 %), all amounts are euros.
 */

export const FIELDS = [
  { id: 'price', label: 'Kaufpreis', min: 200000, max: 2500000, step: 10000, initial: 1100000, currency: true },
  { id: 'rent', label: 'Kaltmiete pro Monat', min: 500, max: 12000, step: 50, initial: 5100, currency: true },
  { id: 'equity', label: 'Eigenkapital', min: 20000, max: 1000000, step: 10000, initial: 250000, currency: true },
  { id: 'purchaseCosts', label: 'Kaufnebenkosten in %', min: 0, max: 15, step: 0.1, initial: 10 },
  { id: 'interest', label: 'Sollzins in %', min: 0.5, max: 8, step: 0.05, initial: 4.5 },
  { id: 'repayment', label: 'Anfangstilgung in %', min: 1, max: 6, step: 0.1, initial: 2 },
  { id: 'years', label: 'Zinsbindung in Jahren', min: 5, max: 20, step: 1, initial: 15 },
  { id: 'growth', label: 'Wertzuwachs pro Jahr in %', min: -2, max: 5, step: 0.1, initial: 1 },
  { id: 'rentCosts', label: 'Kosten der Miete in %', min: 0, max: 40, step: 1, initial: 20 },
  { id: 'targetReturn', label: 'Wunschrendite in %', min: 0, max: 10, step: 0.1, initial: 4 },
];

export const DEFAULTS = Object.fromEntries(FIELDS.map((field) => [field.id, field.initial]));

export const clampToField = (field, value) => Math.min(field.max, Math.max(field.min, value));

/** Fills missing or invalid entries with defaults and clamps the rest. */
export const sanitizeValues = (stored) =>
  Object.fromEntries(
    FIELDS.map((field) => {
      const value = stored?.[field.id];
      return [field.id, Number.isFinite(value) ? clampToField(field, value) : field.initial];
    })
  );

/** Annuity loan until the end of the fixed-interest period. Equity covers the purchase costs first. */
export const calculateLoan = (values, price = values.price) => {
  const months = Math.round(values.years * 12);
  const monthlyInterest = values.interest / 1200;
  const totalCost = price * (1 + values.purchaseCosts / 100);
  const amount = Math.max(0, totalCost - values.equity);
  const annuity = (amount * (values.interest + values.repayment)) / 1200;

  let remaining = amount;
  let paid = 0;
  const payments = [];
  for (let month = 0; month < months; month++) {
    const due = remaining * (1 + monthlyInterest);
    const payment = Math.min(annuity, due);
    remaining = Math.max(0, due - payment);
    paid += payment;
    payments.push(payment);
  }
  return { amount, remaining, paid, payments, months, ownFunds: totalCost - amount };
};

/** Monthly rent at which the invested equity earns exactly the target return. Can be negative. */
export const requiredRent = (values, price = values.price) => {
  const loan = calculateLoan(values, price);
  const monthlyReturn = (1 + values.targetReturn / 100) ** (1 / 12) - 1;

  let discount = 1;
  let annuityFactor = 0;
  let discountedPayments = 0;
  for (const payment of loan.payments) {
    discount /= 1 + monthlyReturn;
    annuityFactor += discount;
    discountedPayments += payment * discount;
  }
  const saleProceeds = price * (1 + values.growth / 100) ** values.years - loan.remaining;
  return (
    (loan.ownFunds + discountedPayments - saleProceeds * discount) /
    (annuityFactor * (1 - values.rentCosts / 100))
  );
};

/** Highest price the current rent supports, or null if there is no limit. */
export const maximumPrice = (values) => {
  let low = 0;
  let high = 2e7;
  if (requiredRent(values, high) <= values.rent) return null;
  for (let i = 0; i < 45; i++) {
    const middle = (low + high) / 2;
    if (requiredRent(values, middle) <= values.rent) low = middle;
    else high = middle;
  }
  return low;
};

export const calculateResult = (values) => {
  const loan = calculateLoan(values);
  const appreciation = values.price * ((1 + values.growth / 100) ** values.years - 1);
  const monthlyNetRent = values.rent * (1 - values.rentCosts / 100);
  const netRent = monthlyNetRent * loan.months;
  const interestPaid = loan.paid - (loan.amount - loan.remaining);
  const purchaseCosts = (values.price * values.purchaseCosts) / 100;

  return {
    profit: appreciation + netRent - interestPaid - purchaseCosts,
    appreciation,
    netRent,
    interestPaid,
    purchaseCosts,
    remainingDebt: loan.remaining,
    monthlyCashflow: monthlyNetRent - (loan.payments[0] || 0),
    requiredRent: Math.max(0, requiredRent(values)),
    maximumPrice: maximumPrice(values),
  };
};
