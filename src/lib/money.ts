import { Decimal } from "decimal.js";

const MoneyDecimal = Decimal.clone({ precision: 28, rounding: Decimal.ROUND_HALF_UP });
const maxMoney = new MoneyDecimal("999999999999.99");

export function money(value: string): Decimal {
  if (!/^(0|[1-9]\d*)(\.\d{1,2})?$/.test(value)) throw new Error("Money must be a nonnegative decimal string with at most two fractional digits");
  const amount = new MoneyDecimal(value);
  if (amount.greaterThan(maxMoney)) throw new Error("Money exceeds the supported database precision");
  return amount;
}

export function sumMoney(values: readonly string[]): string {
  const result = values.reduce((total, value) => total.plus(money(value)), new MoneyDecimal(0));
  return money(result.toFixed(2)).toFixed(2);
}

export function toPaise(value: string): number {
  const amount = money(value).times(100);
  if (!amount.isInteger() || amount.greaterThan(Number.MAX_SAFE_INTEGER)) throw new Error("Invalid payment amount");
  return amount.toNumber();
}
