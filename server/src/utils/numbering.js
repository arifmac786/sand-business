export async function nextDocumentNumber(model, businessId, field, prefix) {
  const latest = await model.findOne({
    businessId,
    [field]: { $regex: `^${prefix}\\d{6}$` }
  })
    .sort({ [field]: -1 })
    .select(field)
    .lean();

  const sequence = latest
    ? Number(latest[field].slice(prefix.length)) + 1
    : 1;
  return `${prefix}${String(sequence).padStart(6, "0")}`;
}
