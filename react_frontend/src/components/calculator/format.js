export const roundToThousand = (value) => Math.round(value / 1000) * 1000;

export const formatEuro = (value) => {
  const rounded = Math.round(value);
  return `${rounded < 0 ? '−' : ''}${Math.abs(rounded).toLocaleString('de-DE')} €`;
};

export const formatSignedEuro = (value) => (Math.round(value) > 0 ? '+' : '') + formatEuro(value);

export const formatCurrencyInput = (value) =>
  value.toLocaleString('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: value % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  });

/** Parses German number input such as "1.100.000,50 €". Returns NaN if there is no number. */
export const parseCurrencyInput = (text) => {
  const cleaned = text.replace(/[^\d,]/g, '').replace(',', '.');
  return cleaned ? Number(cleaned) : Number.NaN;
};
