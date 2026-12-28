import { useState } from 'react';
import PropTypes from 'prop-types';
import { clampToField } from './calculation';
import { formatCurrencyInput, parseCurrencyInput } from './format';

const ValueField = ({ field, value, onChange }) => {
  // Holds the raw text while typing, so the input is not reformatted under the cursor.
  const [draft, setDraft] = useState(null);

  const parse = (text) => {
    if (field.currency) return parseCurrencyInput(text);
    return text === '' ? Number.NaN : Number(text);
  };

  const handleTyping = (event) => {
    const text = event.target.value;
    setDraft(text);
    const parsed = parse(text);
    if (parsed >= field.min && parsed <= field.max) onChange(field.id, parsed);
  };

  const commit = () => {
    if (draft === null) return;
    const parsed = parse(draft);
    if (Number.isFinite(parsed)) onChange(field.id, clampToField(field, parsed));
    setDraft(null);
  };

  const formatted = field.currency ? formatCurrencyInput(value) : value;
  const inputProps = field.currency
    ? { type: 'text', autoComplete: 'off' }
    : { type: 'number', min: field.min, max: field.max, step: 'any' };

  return (
    <div className="mb-2">
      <div className="d-flex justify-content-between align-items-center gap-2">
        <label htmlFor={`calculator-${field.id}`} className="form-label mb-0">{field.label}</label>
        <input
          {...inputProps}
          id={`calculator-${field.id}`}
          className="form-control text-end calculator-input"
          inputMode="decimal"
          value={draft ?? formatted}
          onChange={handleTyping}
          onBlur={commit}
          onKeyDown={(event) => event.key === 'Enter' && commit()}
        />
      </div>
      <input
        type="range"
        className="form-range"
        aria-label={`${field.label} (Regler)`}
        min={field.min}
        max={field.max}
        step={field.step}
        value={value}
        onChange={(event) => {
          setDraft(null);
          onChange(field.id, Number(event.target.value));
        }}
      />
    </div>
  );
};

ValueField.propTypes = {
  field: PropTypes.shape({
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    min: PropTypes.number.isRequired,
    max: PropTypes.number.isRequired,
    step: PropTypes.number.isRequired,
    currency: PropTypes.bool,
  }).isRequired,
  value: PropTypes.number.isRequired,
  onChange: PropTypes.func.isRequired,
};

export default ValueField;
