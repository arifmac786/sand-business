export function summarizeStockMovementTotals(movements) {
  return movements.reduce(
    (totals, movement) => {
      if (movement.baseQuantity > 0) {
        totals.totalStockReceivedQuantity += movement.baseQuantity;
      }
      if (movement.movementType === "SALE") {
        totals.totalSoldQuantity += Math.abs(movement.baseQuantity);
      }
      return totals;
    },
    {
      totalStockReceivedQuantity: 0,
      totalSoldQuantity: 0
    }
  );
}
