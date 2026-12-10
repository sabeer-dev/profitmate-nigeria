import { roundMoney, toNumber } from "./format";

/**
 * The single source of truth for every Business Record calculation.
 *
 * Total Revenue      = Selling Price × Quantity
 * Total Product Cost = Buying Price × Quantity
 * Total Expenses     = Total Product Cost + Additional Expenses
 * Net Profit         = Total Revenue − Total Expenses
 * Profit Margin      = (Net Profit ÷ Total Revenue) × 100
 * Profit Per Item    = Net Profit ÷ Quantity
 */
export function computeTotals({
  buyingPrice,
  sellingPrice,
  quantity,
  additionalExpenses,
}) {
  const buy = Math.max(0, toNumber(buyingPrice));
  const sell = Math.max(0, toNumber(sellingPrice));
  const qty = Math.max(0, toNumber(quantity));
  const extra = Math.max(0, toNumber(additionalExpenses));

  const totalRevenue = sell * qty;
  const totalProductCost = buy * qty;
  const totalExpenses = totalProductCost + extra;
  const netProfit = totalRevenue - totalExpenses;
  const profitMargin =
    totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
  const profitPerItem = qty > 0 ? netProfit / qty : 0;

  return {
    buyingPrice: buy,
    sellingPrice: sell,
    quantity: qty,
    additionalExpenses: extra,
    totalRevenue: roundMoney(totalRevenue),
    totalProductCost: roundMoney(totalProductCost),
    totalExpenses: roundMoney(totalExpenses),
    netProfit: roundMoney(netProfit),
    profitMargin: Math.round(profitMargin * 100) / 100,
    profitPerItem: roundMoney(profitPerItem),
  };
}

/**
 * A fingerprint used only to catch accidental double-saves of the same
 * calculation. Values are rounded to kobo so tiny input differences match.
 */
export function calculationSignature(record) {
  const normalize = (value) => roundMoney(Math.max(0, toNumber(value))).toFixed(2);
  return [
    String(record.businessName || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase(),
    String(record.productName || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase(),
    normalize(record.buyingPrice),
    normalize(record.sellingPrice),
    normalize(record.quantity),
    normalize(record.additionalExpenses),
  ].join("|");
}
