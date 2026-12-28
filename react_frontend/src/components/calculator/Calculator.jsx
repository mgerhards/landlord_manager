import { useEffect, useState } from 'react';
import BreakEvenChart from './BreakEvenChart';
import ValueField from './ValueField';
import { calculateResult, DEFAULTS, FIELDS, sanitizeValues } from './calculation';
import { formatEuro, formatSignedEuro, roundToThousand } from './format';
import './Calculator.css';

const STORAGE_KEY = 'breakEvenCalculator';

const loadValues = () => {
  try {
    return sanitizeValues(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return DEFAULTS;
  }
};

const Calculator = () => {
  const [values, setValues] = useState(loadValues);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
    } catch {
      // The calculator also works without storage, the values are just not remembered.
    }
  }, [values]);

  const handleChange = (id, value) => setValues((current) => ({ ...current, [id]: value }));

  const result = calculateResult(values);
  const rentDifference = Math.round(values.rent - result.requiredRent);
  const reached = rentDifference >= 0;

  const facts = [
    ['Nötige Kaltmiete', formatEuro(result.requiredRent)],
    ['Höchster Kaufpreis', result.maximumPrice === null ? 'keine Grenze' : formatEuro(roundToThousand(result.maximumPrice))],
    ['Monatlich nach Rate', formatSignedEuro(result.monthlyCashflow)],
    ['Restschuld', formatEuro(roundToThousand(result.remainingDebt))],
  ];
  const breakdown = [
    ['Wertzuwachs', result.appreciation],
    ['Miete nach Kosten', result.netRent],
    ['Zinsen', -result.interestPaid],
    ['Kaufnebenkosten', -result.purchaseCosts],
  ];

  return (
    <div className="container-fluid calculator">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h2 className="fs-3 mb-0">Immobilien Grenzrechner</h2>
        <p className={`alert ${reached ? 'alert-success' : 'alert-warning'} calculator-verdict`} aria-live="polite" aria-atomic="true">
          {reached
            ? `Wunschrendite erreicht. Die Miete liegt ${formatEuro(rentDifference)} über der Grenze.`
            : `Wunschrendite verfehlt. Es fehlen ${formatEuro(-rentDifference)} Miete im Monat.`}
        </p>
      </div>

      <div className="card">
        <div className="card-body calculator-summary">
          <div className="calculator-summary-profit">
            <div className="text-muted small">
              {result.profit < 0 ? 'Verlust' : 'Gewinn'} nach {values.years.toLocaleString('de-DE')} Jahren, vor Steuern
            </div>
            <output className="calculator-profit">{formatSignedEuro(roundToThousand(result.profit))}</output>
          </div>
          {facts.map(([label, value]) => (
            <div key={label}>
              <div className="text-muted small">{label}</div>
              <div className="fs-5 fw-semibold">{value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="calculator-columns">
        <div className="card">
          <div className="card-body d-flex flex-column">
            <h3 className="fs-6 fw-semibold">Welche Miete trägt welchen Kaufpreis?</h3>
            <BreakEvenChart values={values} />
            <dl className="calculator-breakdown">
              {breakdown.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{formatSignedEuro(roundToThousand(value))}</dd>
                </div>
              ))}
            </dl>
            <p className="calculator-note text-muted">
              Die Grenzlinie zeigt die Kaltmiete, bei der dein eingesetztes Geld genau die Wunschrendite bringt.
              Das Eigenkapital bezahlt zuerst die Nebenkosten. Nicht enthalten sind Steuern, Mietsteigerungen und
              Verkaufskosten. Der Sollzins passt sich nicht von selbst an, wenn du das Eigenkapital änderst.
              Beispielrechnung, keine Finanzberatung.
            </p>
          </div>
        </div>
        <div className="card">
          <div className="card-body d-flex flex-column">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h3 className="fs-6 fw-semibold mb-0">Annahmen</h3>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setValues(DEFAULTS)}>
                Zurücksetzen
              </button>
            </div>
            <div className="calculator-fields">
              {FIELDS.map((field) => (
                <ValueField key={field.id} field={field} value={values[field.id]} onChange={handleChange} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Calculator;
