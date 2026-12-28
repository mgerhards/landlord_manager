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
    <div className="container calculator py-3">
      <h2>Immobilien Grenzrechner</h2>

      <div className="card mb-3">
        <div className="card-body">
          <p className="mb-0 text-muted">
            {result.profit < 0 ? 'Verlust' : 'Gewinn'} nach {values.years.toLocaleString('de-DE')} Jahren, vor Steuern
          </p>
          <output className="calculator-profit">{formatSignedEuro(roundToThousand(result.profit))}</output>
          <p className={`alert ${reached ? 'alert-success' : 'alert-warning'} py-2 my-3`} aria-live="polite" aria-atomic="true">
            {reached
              ? `Wunschrendite erreicht. Die Miete liegt ${formatEuro(rentDifference)} über der Grenze.`
              : `Wunschrendite verfehlt. Es fehlen ${formatEuro(-rentDifference)} Miete im Monat.`}
          </p>
          <div className="row g-3">
            {facts.map(([label, value]) => (
              <div key={label} className="col-6 col-xl-3">
                <div className="text-muted">{label}</div>
                <div className="fs-4 fw-semibold">{value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="card">
            <div className="card-body">
              <h3 className="fs-5">Welche Miete trägt welchen Kaufpreis?</h3>
              <BreakEvenChart values={values} />
              <dl className="mt-3 mb-0">
                {breakdown.map(([label, value]) => (
                  <div key={label} className="d-flex justify-content-between border-top py-2">
                    <dt className="fw-normal">{label}</dt>
                    <dd className="mb-0 fw-semibold">{formatSignedEuro(roundToThousand(value))}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card">
            <div className="card-body">
              <h3 className="fs-5">Annahmen</h3>
              {FIELDS.map((field) => (
                <ValueField key={field.id} field={field} value={values[field.id]} onChange={handleChange} />
              ))}
              <button type="button" className="btn btn-outline-secondary mt-2" onClick={() => setValues(DEFAULTS)}>
                Zurücksetzen
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="text-muted small mt-3">
        <p className="mb-1">
          Die Grenzlinie zeigt die Kaltmiete, bei der dein eingesetztes Geld genau die Wunschrendite bringt.
          Das Eigenkapital bezahlt zuerst die Nebenkosten.
        </p>
        <p>
          Nicht enthalten sind Steuern, Mietsteigerungen und Verkaufskosten. Der Sollzins passt sich nicht von
          selbst an, wenn du das Eigenkapital änderst. Beispielrechnung, keine Finanzberatung.
        </p>
      </div>
    </div>
  );
};

export default Calculator;
