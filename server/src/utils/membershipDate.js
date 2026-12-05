const addOneMonth = (date) => {
  const result = new Date(date);

  const originalDay = result.getUTCDate();

  // Move to the first day of the next month.
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + 1);

  // Clamp to the last valid day of the target month.
  const lastDay = new Date(
    Date.UTC(
      result.getUTCFullYear(),
      result.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  result.setUTCDate(Math.min(originalDay, lastDay));

  return result;
};

const calculateExpiry = (startDate, durationMonths = 1) => {
  const expiry = new Date(startDate);

  const originalDay = expiry.getUTCDate();

  expiry.setUTCDate(1);
  expiry.setUTCMonth(expiry.getUTCMonth() + durationMonths);

  const lastDay = new Date(
    Date.UTC(
      expiry.getUTCFullYear(),
      expiry.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  expiry.setUTCDate(Math.min(originalDay, lastDay));

  return expiry;
};

module.exports = {
  addOneMonth,
  calculateExpiry,
};