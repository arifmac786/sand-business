export function buildStockLotsFromHistory({
  businessId,
  purchases,
  sales,
  movements
}) {
  const purchasesById = new Map(
    purchases.map((purchase) => [String(purchase._id), purchase])
  );
  const salesById = new Map(
    sales.map((sale) => [String(sale._id), sale])
  );
  const lots = [];

  function consumeOldest(quantity, throughDate) {
    let remaining = quantity;
    for (const lot of lots) {
      if (new Date(lot.date) > new Date(throughDate)) continue;
      const consumed = Math.min(lot.availableBaseQuantity, remaining);
      lot.availableBaseQuantity -= consumed;
      remaining -= consumed;
      if (remaining === 0) break;
    }
  }

  const orderedMovements = [...movements].sort(
    (left, right) =>
      new Date(left.date) - new Date(right.date) ||
      new Date(left.createdAt || 0) - new Date(right.createdAt || 0)
  );

  for (const movement of orderedMovements) {
    if (movement.movementType === "PURCHASE") {
      const purchase = purchasesById.get(String(movement.sourceId));
      if (!purchase) continue;

      purchase.items.forEach((item, index) => {
        lots.push({
          businessId,
          sourceType: "purchase",
          sourceId: purchase._id,
          sourceItemIndex: index,
          purchaseNumber: purchase.purchaseNumber,
          invoiceNumber: purchase.invoiceNumber || purchase.purchaseNumber,
          supplierId: purchase.supplierId,
          description: item.description || "Sand",
          unitCode: item.unit,
          receivedBaseQuantity: item.baseQuantity,
          availableBaseQuantity: item.baseQuantity,
          date: purchase.purchaseDate
        });
      });
      continue;
    }

    if (movement.baseQuantity > 0) {
      lots.push({
        businessId,
        sourceType: movement.sourceType || "stock-adjustment",
        sourceId: movement.sourceId,
        sourceItemIndex: 0,
        purchaseNumber: "",
        invoiceNumber: `STOCK-${String(movement.sourceId).slice(-8)}`,
        supplierId: null,
        description: movement.description || "Stock adjustment",
        unitCode: movement.unitCode,
        receivedBaseQuantity: movement.baseQuantity,
        availableBaseQuantity: movement.baseQuantity,
        date: movement.date
      });
      continue;
    }

    const sale = movement.movementType === "SALE"
      ? salesById.get(String(movement.sourceId))
      : null;
    const quantity = sale
      ? sale.items.reduce((sum, item) => sum + item.baseQuantity, 0)
      : Math.abs(movement.baseQuantity);
    consumeOldest(quantity, movement.date);
  }

  return lots;
}
