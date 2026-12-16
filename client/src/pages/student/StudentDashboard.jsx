import { useState, useEffect, memo } from "react";
import { Link } from "react-router-dom";
import { getOwnDashboard } from "../../services/studentService";
import {
  createOnlineOrder,
  verifyOnlinePayment,
} from "../../services/paymentService";
import { useToast } from "../../hooks/useToast";
import { formatDate, formatDateTime, formatINR } from "../../utils/format";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import Alert from "../../components/ui/Alert";
import Spinner from "../../components/ui/Spinner";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import {
  MembershipIcon,
  CalendarIcon,
  PaymentsIcon,
  PhoneIcon,
  MailIcon,
  MapPinIcon,
  EditIcon,
  RefreshIcon,
  ReceiptIcon,
  ShieldIcon,
  LinkIcon,
} from "../../components/ui/Icons";

const SummaryCard = memo(function SummaryCard({
  label,
  value,
  sub,
  Icon,
  highlight = false,
}) {
  return (
    <Card
      hover
      className={`flex items-start gap-3 h-full ${
        highlight ? "border-gold-500/35 bg-gold-500/[0.06]" : ""
      }`}
    >
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${
          highlight
            ? "bg-gradient-to-br from-gold-400 to-gold-600 border-gold-300/50 text-forest-950 shadow-sm"
            : "bg-gradient-to-br from-gold-500/18 to-emerald-800/30 border-gold-500/25 text-gold-400"
        }`}
      >
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sand-300 text-[10px] uppercase tracking-wider font-semibold mb-0.5">
          {label}
        </p>
        <p className="text-cream-50 text-lg sm:text-xl font-bold leading-tight tabular-nums truncate">
          {value ?? "—"}
        </p>
        {sub && (
          <p className="text-sand-400 text-[11px] mt-1 truncate">{sub}</p>
        )}
      </div>
    </Card>
  );
});

const InfoRow = memo(function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 border-b border-sand-300/10 last:border-0">
      <span className="text-sand-300 text-[10px] uppercase tracking-wider font-semibold">
        {label}
      </span>
      <span className="text-cream-100 text-[13px] font-medium capitalize">
        {value || "—"}
      </span>
    </div>
  );
});

export default function StudentDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [payingId, setPayingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getOwnDashboard()
      .then((res) => {
        if (cancelled) return;
        setData(res.data.data);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const handlePayOnline = async (payment) => {
    const membershipId = payment?.membership?._id;
    if (!membershipId) return;

    if (!window.Razorpay) {
      toast.error(
        "Razorpay checkout script is not loaded. Refresh the page and try again.",
      );
      return;
    }

    setPayingId(membershipId);
    try {
      const { data: orderRes } = await createOnlineOrder({ membershipId });

      const order = orderRes.data;

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Library Management System",
        description:
          payment.membership?.planSnapshot?.name || "Membership Payment",
        order_id: order.orderId,
        prefill: {
          name: data?.student?.fullName,
          email: data?.student?.email,
          contact: data?.student?.phone,
        },
        theme: { color: "#C9A84C" },
        handler: async (response) => {
          try {
            await verifyOnlinePayment(response);
            toast.success("Payment verified! Your membership is now active.");
            setSelectedPayment(null);
            setLoading(true);
            setReloadKey((k) => k + 1);
          } catch (verifyErr) {
            toast.error(verifyErr.message);
          } finally {
            setPayingId(null);
          }
        },
        modal: {
          ondismiss: () => {
            setPayingId(null);
            setReloadKey((k) => k + 1);
          },
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(err.message);
      setPayingId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col justify-center items-center h-56 gap-2.5">
        <Spinner size="lg" />
        <p className="text-sand-300 text-xs">Loading your dashboard…</p>
      </div>
    );
  }

  const student = data?.student;
  const memberships = data?.memberships ?? [];
  const payments = data?.payments ?? [];

  const activeMembership =
    memberships.find((m) => m.status === "active") ??
    memberships.find((m) => m.status === "scheduled") ??
    memberships[0] ??
    null;

  const paidPayments = payments.filter((p) => p.status === "paid");
  const totalPaidPaise = paidPayments.reduce(
    (sum, p) => sum + (p.amountPaise || 0),
    0,
  );

  const daysRemaining =
    activeMembership?.expiresAt &&
    ["active", "scheduled"].includes(activeMembership.status)
      ? Math.max(
          0,
          Math.ceil(
            (new Date(activeMembership.expiresAt) - new Date()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : null;

  const formattedAddress = student?.address
    ? [
        student.address.street,
        student.address.city,
        student.address.state,
        student.address.pincode,
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <div className="max-w-5xl mx-auto space-y-4 animate-fade-in">
      <PageHeader
        title={`Welcome, ${student?.fullName ?? "Student"}`}
        subtitle={`Member ID: ${student?.studentId ?? "—"}`}
        action={
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefresh}
              disabled={loading}
            >
              <RefreshIcon
                className={`w-3 h-3 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Link to="/student/profile">
              <Button variant="primary" size="sm">
                <EditIcon className="w-3 h-3" />
                Edit Profile &amp; Password
              </Button>
            </Link>
          </div>
        }
      />

      {error && (
        <Alert type="error" message={error} onDismiss={() => setError(null)} />
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <SummaryCard
          label="Membership Status"
          value={
            activeMembership
              ? activeMembership.status.charAt(0).toUpperCase() +
                activeMembership.status.slice(1)
              : "No Plan"
          }
          sub={
            activeMembership?.planSnapshot?.name ?? "No membership assigned yet"
          }
          Icon={MembershipIcon}
          highlight={activeMembership?.status === "active"}
        />
        <SummaryCard
          label="Expiry Date"
          value={
            activeMembership?.expiresAt
              ? formatDate(activeMembership.expiresAt)
              : "—"
          }
          sub={
            daysRemaining !== null
              ? `${daysRemaining} day${daysRemaining === 1 ? "" : "s"} remaining`
              : activeMembership?.status === "pending"
                ? "Awaiting payment activation"
                : "No active expiry"
          }
          Icon={CalendarIcon}
        />
        <SummaryCard
          label="Total Paid"
          value={formatINR(totalPaidPaise)}
          sub={`${paidPayments.length} confirmed payment${paidPayments.length === 1 ? "" : "s"}`}
          Icon={PaymentsIcon}
        />
        <SummaryCard
          label="Account Status"
          value={student?.status === "active" ? "Active" : "Inactive"}
          sub={
            student?.createdAt ? `Joined ${formatDate(student.createdAt)}` : ""
          }
          Icon={ShieldIcon}
        />
      </div>

      {/* Personal Details + Current Membership */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1 h-fit">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-cream-50 font-bold text-[13px] gold-accent-left">
              Personal Details
            </h3>
            <Link
              to="/student/profile"
              className="text-gold-300 text-[11px] hover:text-gold-200 font-semibold flex items-center gap-1"
            >
              <EditIcon className="w-3 h-3" />
              Edit
            </Link>
          </div>

          <div className="flex items-center gap-3 pb-3 mb-2 border-b border-sand-300/12">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-800 to-forest-900 border border-gold-500/35 flex items-center justify-center text-gold-300 font-bold text-base shrink-0">
              {student?.fullName?.[0]?.toUpperCase() ?? "S"}
            </div>
            <div className="min-w-0">
              <p className="text-cream-50 text-[13px] font-bold truncate">
                {student?.fullName}
              </p>
              <p className="text-gold-300/90 text-[11px] font-mono truncate">
                {student?.studentId}
              </p>
            </div>
          </div>

          <InfoRow
            label="Email"
            value={
              student?.email ? (
                <span className="normal-case flex items-center gap-1.5">
                  <MailIcon className="w-3 h-3 text-gold-400 shrink-0" />
                  <span className="truncate">{student.email}</span>
                </span>
              ) : (
                "—"
              )
            }
          />
          <InfoRow
            label="Phone"
            value={
              student?.phone ? (
                <span className="font-mono flex items-center gap-1.5">
                  <PhoneIcon className="w-3 h-3 text-gold-400 shrink-0" />
                  {student.phone}
                </span>
              ) : (
                "—"
              )
            }
          />
          <InfoRow
            label="Date of Birth"
            value={formatDate(student?.dateOfBirth)}
          />
          <InfoRow label="Gender" value={student?.gender?.replace(/_/g, " ")} />
          <InfoRow
            label="Address"
            value={
              formattedAddress ? (
                <span className="normal-case flex items-start gap-1.5">
                  <MapPinIcon className="w-3 h-3 text-gold-400 shrink-0 mt-0.5" />
                  <span>{formattedAddress}</span>
                </span>
              ) : (
                "No address on file"
              )
            }
          />
        </Card>

        <div className="lg:col-span-2 space-y-4">
          {/* Active / Latest Membership */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-cream-50 font-bold text-[13px] gold-accent-left">
                Membership Overview
              </h3>
              {activeMembership && <Badge status={activeMembership.status} />}
            </div>

            {activeMembership ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ["Plan", activeMembership.planSnapshot?.name],
                  ["Fee", formatINR(activeMembership.amountPaise)],
                  ["Start Date", formatDate(activeMembership.startDate)],
                  ["Expiry Date", formatDate(activeMembership.expiresAt)],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="p-3 rounded-lg bg-forest-900/60 border border-sand-300/12"
                  >
                    <p className="text-sand-300 text-[10px] uppercase tracking-wider font-semibold mb-1">
                      {label}
                    </p>
                    <p className="text-cream-50 text-[13px] font-semibold tabular-nums truncate">
                      {val}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                Icon={MembershipIcon}
                title="No membership assigned"
                description="Contact the library desk to assign and activate a monthly plan."
                className="py-6"
              />
            )}

            {memberships.length > 1 && (
              <div className="mt-3 pt-3 border-t border-sand-300/12">
                <p className="text-sand-300 text-[10px] uppercase tracking-wider font-semibold mb-2">
                  Membership Cycles ({memberships.length})
                </p>
                <div className="divide-y divide-sand-300/10">
                  {memberships.map((m) => (
                    <div
                      key={m._id}
                      className="flex items-center justify-between gap-3 py-2 text-[13px]"
                    >
                      <div className="min-w-0">
                        <p className="text-cream-100 font-medium truncate">
                          {m.planSnapshot?.name}
                        </p>
                        <p className="text-sand-300 text-[11px] tabular-nums">
                          {m.startDate
                            ? `${formatDate(m.startDate)} – ${formatDate(m.expiresAt)}`
                            : "Awaiting activation"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-gold-300 text-xs font-bold tabular-nums">
                          {formatINR(m.amountPaise)}
                        </span>
                        <Badge status={m.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Payment History */}
          <Card className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-sand-300/12 flex items-center justify-between">
              <h3 className="text-cream-50 font-bold text-[13px] gold-accent-left">
                Payment History
              </h3>
            </div>

            {payments.length === 0 ? (
              <EmptyState
                Icon={PaymentsIcon}
                title="No payment history yet"
                description="Your membership receipts and payment transactions will appear here."
                className="py-8"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-sand-300/12 bg-forest-900/55">
                      {[
                        "Date",
                        "Plan",
                        "Method",
                        "Amount",
                        "Status",
                        "Receipt",
                      ].map((h, i) => (
                        <th
                          key={h}
                          className={`text-left text-sand-300 font-semibold px-2.5 py-2.5 sm:px-4 uppercase text-[10px] tracking-wider
                            ${i === 1 ? "hidden sm:table-cell" : ""}
                            ${i === 2 ? "hidden md:table-cell" : ""}
                            ${i === 5 ? "text-right" : ""}`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p, i) => (
                      <tr
                        key={p._id}
                        onClick={() => setSelectedPayment(p)}
                        className={`table-row-hover border-b border-sand-300/10 cursor-pointer ${
                          i % 2 === 1 ? "bg-forest-900/25" : ""
                        }`}
                      >
                        <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-cream-100 text-xs tabular-nums whitespace-nowrap">
                          {formatDate(p.paidAt || p.createdAt)}
                        </td>
                        <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-sand-200 hidden sm:table-cell">
                          {p.membership?.planSnapshot?.name ?? "Membership"}
                        </td>
                        <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 hidden md:table-cell">
                          <Badge
                            status={p.method}
                            label={p.method?.replace(/_/g, " ")}
                          />
                        </td>
                        <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-gold-300 font-bold tabular-nums whitespace-nowrap">
                          {formatINR(p.amountPaise)}
                        </td>
                        <td className="px-2.5 py-2 sm:px-4 sm:py-2.5">
                          <Badge status={p.status} />
                        </td>
                        <td className="px-2.5 py-2 sm:px-4 sm:py-2.5 text-right whitespace-nowrap">
                          {p.status === "pending" && p.membership?._id ? (
                            (p.retryCount ?? 0) < 3 ? (
                              <Button
                                variant="primary"
                                size="sm"
                                loading={payingId === p.membership._id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePayOnline(p);
                                }}
                                title={`Attempt ${(p.retryCount ?? 0) + 1} of 3`}
                              >
                                <LinkIcon className="w-3 h-3" />
                                Pay Online
                              </Button>
                            ) : (
                              <span className="text-sand-400 text-[11px] font-medium">
                                Max attempts (3/3)
                              </span>
                            )
                          ) : (
                            <span className="text-gold-300 text-[11px] font-semibold">
                              {p.receiptNumber || "View →"}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Receipt Modal */}
      <Modal
        open={!!selectedPayment}
        onClose={() => setSelectedPayment(null)}
        title="Payment Receipt"
        subtitle={selectedPayment?.receiptNumber || "Transaction details"}
        maxWidth="max-w-sm"
      >
        {selectedPayment && (
          <div className="space-y-2.5">
            {selectedPayment.receiptNumber && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gold-500/10 border border-gold-500/30">
                <ReceiptIcon className="w-3.5 h-3.5 text-gold-300 shrink-0" />
                <span className="font-mono text-[11px] font-semibold text-gold-200">
                  {selectedPayment.receiptNumber}
                </span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-x-3">
              <InfoRow
                label="Amount"
                value={
                  <span className="text-gold-300 font-bold tabular-nums">
                    {formatINR(selectedPayment.amountPaise)}
                  </span>
                }
              />
              <InfoRow
                label="Status"
                value={<Badge status={selectedPayment.status} />}
              />
              <InfoRow
                label="Method"
                value={selectedPayment.method?.replace(/_/g, " ")}
              />
              <InfoRow
                label="Paid At"
                value={
                  <span className="tabular-nums normal-case">
                    {formatDateTime(
                      selectedPayment.paidAt || selectedPayment.createdAt,
                    )}
                  </span>
                }
              />
              {selectedPayment.membership?.planSnapshot?.name && (
                <InfoRow
                  label="Plan"
                  value={selectedPayment.membership.planSnapshot.name}
                />
              )}
              {selectedPayment.reference && (
                <InfoRow
                  label="Reference"
                  value={
                    <span className="font-mono text-[11px] normal-case">
                      {selectedPayment.reference}
                    </span>
                  }
                />
              )}
            </div>

            {selectedPayment.status === "pending" &&
              selectedPayment.membership?._id && (
                <div className="pt-2 border-t border-sand-300/12">
                  {(selectedPayment.retryCount ?? 0) < 3 ? (
                    <Button
                      variant="primary"
                      className="w-full justify-center"
                      loading={payingId === selectedPayment.membership._id}
                      onClick={() => handlePayOnline(selectedPayment)}
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      Pay Online (Attempt{" "}
                      {(selectedPayment.retryCount ?? 0) + 1}/3)
                    </Button>
                  ) : (
                    <p className="text-center text-sand-300 text-xs">
                      Maximum 3 payment attempts reached. Please contact the
                      library administrator.
                    </p>
                  )}
                </div>
              )}
          </div>
        )}
      </Modal>
    </div>
  );
}
