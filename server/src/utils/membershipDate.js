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
  calculateExpiry,
};