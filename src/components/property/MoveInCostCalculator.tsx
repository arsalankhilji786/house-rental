"use client";

import { useState } from "react";
import { formatPKR } from "@/lib/format";

export function MoveInCostCalculator({
  monthlyRent,
  securityDeposit,
  advanceAmount,
}: {
  monthlyRent: number;
  securityDeposit: number;
  advanceAmount: number;
}) {
  const [rent, setRent] = useState(monthlyRent);
  const [deposit, setDeposit] = useState(securityDeposit);
  const [advance, setAdvance] = useState(advanceAmount);
  const [other, setOther] = useState(0);
  const total = rent + deposit + advance + other;

  const numberField = (
    label: string,
    value: number,
    onChange: (value: number) => void,
  ) => (
    <label className="field">
      <span className="field-label">{label}</span>
      <input type="number" min={0} step={1000} value={value}
        onChange={(event) => onChange(Math.max(0, Number(event.currentTarget.value) || 0))} />
    </label>
  );

  return (
    <details className="move-in-calculator">
      <summary>Estimate your move-in cost</summary>
      <p className="muted">Adjust the listed amounts and add any other one-time charges.</p>
      <div className="grid-2">
        {numberField("One month's rent", rent, setRent)}
        {numberField("Security deposit", deposit, setDeposit)}
        {numberField("Advance", advance, setAdvance)}
        {numberField("Other costs", other, setOther)}
      </div>
      <p className="move-in-calculator-total">
        <span>Estimated total</span><strong>{formatPKR(total)}</strong>
      </p>
      <p className="field-hint">
        Advance terms can vary; confirm whether advance already includes rent before paying.
      </p>
    </details>
  );
}
