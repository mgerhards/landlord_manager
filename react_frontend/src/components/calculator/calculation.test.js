import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateLoan, calculateResult, DEFAULTS, requiredRent, sanitizeValues } from './calculation.js';
import { formatCurrencyInput, parseCurrencyInput } from './format.js';

test('without a loan, growth or target return the rent only has to recover the purchase costs', () => {
  const values = {
    ...DEFAULTS, price: 200000, equity: 1000000, purchaseCosts: 9, years: 10, growth: 0, rentCosts: 0, targetReturn: 0,
  };
  assert.equal(calculateLoan(values).amount, 0);
  assert.ok(Math.abs(requiredRent(values) - 18000 / 120) < 1e-6);
});

test('the loan is never repaid below zero', () => {
  const loan = calculateLoan({ ...DEFAULTS, repayment: 6, interest: 8, years: 20 });
  assert.equal(loan.remaining, 0);
  assert.equal(loan.payments.at(-1), 0);
});

test('at the maximum price the required rent equals the actual rent', () => {
  const { maximumPrice } = calculateResult(DEFAULTS);
  assert.ok(Math.abs(requiredRent(DEFAULTS, maximumPrice) - DEFAULTS.rent) < 0.01);
});

test('the maximum price is unlimited when growth alone beats the target return', () => {
  assert.equal(calculateResult({ ...DEFAULTS, growth: 5, interest: 0.5, targetReturn: 0 }).maximumPrice, null);
});

test('stored values are clamped and completed with defaults', () => {
  const values = sanitizeValues({ price: 1, rent: 'abc', years: 99 });
  assert.equal(values.price, 200000);
  assert.equal(values.rent, DEFAULTS.rent);
  assert.equal(values.years, 20);
  assert.deepEqual(sanitizeValues(null), DEFAULTS);
});

test('currency input is read in German notation', () => {
  assert.equal(parseCurrencyInput('1.100.000,50 €'), 1100000.5);
  assert.equal(parseCurrencyInput(formatCurrencyInput(250000)), 250000);
  assert.ok(Number.isNaN(parseCurrencyInput('')));
});
