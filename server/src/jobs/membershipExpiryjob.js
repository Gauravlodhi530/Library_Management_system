const cron = require("node-cron");
const Membership = require("../models/Membership");

const startMembershipExpiryJob = () => {
  // Run every hour so cancelled memberships are cleaned up promptly.
  cron.schedule("0 * * * *", async () => {
    try {
      const now = new Date();

      // Expire memberships whose validity has ended.
      const expired = await Membership.updateMany(
        {
          status: { $in: ["active", "scheduled"] },
          expiresAt: { $lte: now },
        },
        {
          $set: { status: "expired" },
        }
      );

      // Activate renewals whose start date has arrived.
      const activated = await Membership.updateMany(
        {
          status: "scheduled",
          startDate: { $lte: now },
          expiresAt: { $gt: now },
        },
        {
          $set: { status: "active" },
        }
      );

      // Hard-delete cancelled memberships that were cancelled more than 48 hours ago.
      const cutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000);
      const deleted = await Membership.deleteMany({
        status: "cancelled",
        cancelledAt: { $lte: cutoff },
      });

      console.log("Membership job completed", {
        expired: expired.modifiedCount,
        activated: activated.modifiedCount,
        deletedCancelled: deleted.deletedCount,
      });
    } catch (error) {
      console.error("Membership job failed:", error.message);
    }
  });
};

module.exports = startMembershipExpiryJob;