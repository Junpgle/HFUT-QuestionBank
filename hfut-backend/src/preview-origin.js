// Only the stable PR aliases published by the trusted Qbank preview workflow.
export function isQbankPrPreviewOrigin(origin) {
  return typeof origin === 'string' && /^https:\/\/pr-[1-9]\d*\.question-bank-456\.pages\.dev$/.test(origin);
}
