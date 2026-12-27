
import { useEffect, useState, useCallback } from 'react';

import {
  Wallet,
  CircleCheck,
  Clock,
  Receipt,
  Search,
  Printer,
  CalendarDays,
  FileText,
  ShieldCheck,
} from 'lucide-react';

import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';

import {
  listBills,
  getBill,
  getBillReceipt,
} from '../../api/billingApi';

import {
  formatCurrencyINR as money,
  formatDateIN,
} from '../../utils/format';

import { parseApiError } from '../../utils/errors';

const panel =
  'rounded-2xl border border-[#E5E7EB] bg-white p-5 dark:border-[#30434D] dark:bg-[#1B2933]';

const input =
  'w-full rounded-xl border border-[#E5E7EB] bg-[#F4F4F5] p-3 text-sm outline-none focus:border-[#4295A1] dark:border-[#30434D] dark:bg-[#263640]';

function errorText(error) {
  const parsed = parseApiError(error);

  return parsed.message || 'Unable to load billing details.';
}

function DetailField({ label, value }) {
  return (
    <div>
      <p className="text-xs opacity-60">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold">
        {value ?? '—'}
      </p>
    </div>
  );
}

function formatPaidAt(value) {
  if (!value) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function FeeBreakdown({ bill }) {
  return (
    <div className="space-y-3 text-sm">

      {[
        ['Consultation Fee', bill.consultation_fee],
        ['Medicine Fee', bill.medicine_fee],
        ['Lab Fee', bill.lab_fee],
      ].map(([label, amount]) => (
        <div
          key={label}
          className="flex items-center justify-between gap-3"
        >
          <span className="opacity-70">
            {label}
          </span>

          <span className="font-medium">
            {money(amount)}
          </span>
        </div>
      ))}

      <div className="flex items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4 dark:border-[#30434D]">

        <span className="font-semibold">
          Total Amount
        </span>

        <span className="text-xl font-bold text-[#317781] dark:text-[#80C5CD]">
          {money(bill.total_amount)}
        </span>
      </div>
    </div>
  );
}

// Printable receipt component.

function PaymentReceipt({ receipt }) {
  return (
    <div
      id="patient-print-receipt"
      className="rounded-xl border border-gray-200 bg-white p-6 text-gray-900"
    >

      <div className="border-b border-gray-200 pb-5 text-center">

        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#DBEFED] text-[#317781]">
          <Receipt size={26} />
        </div>

        <h1 className="text-3xl font-bold text-[#317781]">
          Medora
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Hospital Management System
        </p>

        <h2 className="mt-5 text-lg font-bold">
          Payment Receipt
        </h2>

        <p className="mt-1 text-sm text-gray-600">
          {receipt.receipt_number}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-5 py-5">

        <DetailField
          label="Bill Number"
          value={`#${receipt.id}`}
        />

        <DetailField
          label="Payment Status"
          value={receipt.payment_status?.toUpperCase()}
        />

        <DetailField
          label="Patient Name"
          value={receipt.patient_name}
        />

        <DetailField
          label="Patient ID"
          value={receipt.patient_code}
        />

        <DetailField
          label="Doctor"
          value={receipt.doctor_name}
        />

        <DetailField
          label="Appointment Date"
          value={formatDateIN(
            receipt.appointment_date
          )}
        />

        <DetailField
          label="Appointment ID"
          value={`#${receipt.appointment}`}
        />

        <DetailField
          label="Payment Received At (IST)"
          value={formatPaidAt(receipt.paid_at)}
        />
      </div>

      <table className="w-full border-collapse text-sm">

        <thead>
          <tr className="bg-gray-100">
            <th className="border border-gray-200 p-3 text-left">
              Description
            </th>

            <th className="border border-gray-200 p-3 text-right">
              Amount
            </th>
          </tr>
        </thead>

        <tbody>
          {[
            [
              'Consultation Fee',
              receipt.consultation_fee,
            ],
            [
              'Medicine Fee',
              receipt.medicine_fee,
            ],
            [
              'Lab Fee',
              receipt.lab_fee,
            ],
          ].map(([label, amount]) => (
            <tr key={label}>
              <td className="border border-gray-200 p-3">
                {label}
              </td>

              <td className="border border-gray-200 p-3 text-right">
                {money(amount)}
              </td>
            </tr>
          ))}
        </tbody>

        <tfoot>
          <tr className="bg-gray-100 font-bold">
            <td className="border border-gray-200 p-3">
              Total Paid
            </td>

            <td className="border border-gray-200 p-3 text-right">
              {money(receipt.total_amount)}
            </td>
          </tr>
        </tfoot>
      </table>

      <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-center text-sm font-semibold text-emerald-700">
        Payment Received
      </div>

      <div className="mt-6 border-t border-gray-200 pt-4 text-sm">

        <p>
          <strong>Recorded By:</strong>{' '}
          {receipt.created_by_name || '—'}
        </p>

        <p className="mt-5 text-center text-xs text-gray-500">
          This is a system-generated payment receipt.
        </p>

        <p className="mt-2 text-center text-xs text-gray-500">
          Thank you for choosing Medora.
        </p>
      </div>
    </div>
  );
}

export default function PatientBillsPage() {
  const [bills, setBills] = useState([]);
  const [selected, setSelected] = useState(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [mode, setMode] = useState('');

  // Load bills belonging to the authenticated patient.

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await listBills();

      setBills(response.data);

    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => refresh(), 0);
    return () => clearTimeout(timer);
  }, [refresh]);

  // Fetch actual bill or receipt details.

  async function openBill(id, type = 'details') {
    if (busy) return;

    setBusy(true);
    setModalError('');
    setSelected(null);
    setMode(type);

    try {
      const response =
        type === 'receipt'
          ? await getBillReceipt(id)
          : await getBill(id);

      setSelected(response.data);

    } catch (err) {
      setModalError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  function closeModal() {
    if (busy) return;

    setSelected(null);
    setMode('');
    setModalError('');
  }

  // Financial statistics calculated from actual bills.
  // Use integer paise to avoid floating-point addition errors.

  function sumBills(items) {
    return items.reduce(
      (total, item) =>
        total + Math.round(
          Number(item.total_amount) * 100
        ),
      0
    ) / 100;
  }

  const paidBills = bills.filter(
    (item) => item.payment_status === 'paid'
  );

  const pendingBills = bills.filter(
    (item) => item.payment_status === 'pending'
  );

  const stats = [
    {
      label: 'Total Billed',
      amount: sumBills(bills),
      count: bills.length,
      description: 'Total bills',
      icon: Wallet,
      color: 'text-[#4295A1]',
      background: 'bg-[#DBEFED] dark:bg-[#263F46]',
      filter: '',
    },
    {
      label: 'Total Paid',
      amount: sumBills(paidBills),
      count: paidBills.length,
      description: 'Paid bills',
      icon: CircleCheck,
      color: 'text-emerald-500',
      background: 'bg-emerald-50 dark:bg-emerald-950',
      filter: 'paid',
    },
    {
      label: 'Outstanding Amount',
      amount: sumBills(pendingBills),
      count: pendingBills.length,
      description: 'Pending bills',
      icon: Clock,
      color: 'text-amber-500',
      background: 'bg-amber-50 dark:bg-amber-950',
      filter: 'pending',
    },
  ];

  // Search and filter.

  const query = search.trim().toLowerCase();

  const filtered = bills.filter((bill) => {
    const matchesStatus =
      !status || bill.payment_status === status;

    const matchesSearch = [
      bill.doctor_name,
      bill.appointment_date,
      String(bill.id),
      String(bill.appointment),
    ].some((value) =>
      String(value || '')
        .toLowerCase()
        .includes(query)
    );

    return matchesStatus && matchesSearch;
  });

  const pageSize = 6;

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleBills = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="space-y-6">

      {/* Print only the payment receipt. */}

      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }

          html,
          body {
            background: white !important;
            color: black !important;
            overflow: visible !important;
            height: auto !important;
          }

          body * {
            visibility: hidden !important;
          }

          body *:has(#patient-print-receipt) {
            overflow: visible !important;
            position: static !important;
            transform: none !important;
            max-height: none !important;
            height: auto !important;
            width: auto !important;
            max-width: none !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          #patient-print-receipt,
          #patient-print-receipt * {
            visibility: visible !important;
            color: black !important;
            background: white !important;
            box-shadow: none !important;
          }

          #patient-print-receipt {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 10px !important;
            border: none !important;
          }

          #patient-print-receipt tr {
            break-inside: avoid;
          }
        }
      `}</style>

      {/* Page heading */}

      <div>
        <h1 className="text-2xl font-bold">
          My Bills
        </h1>

        <p className="mt-1 text-sm opacity-70">
          View your hospital bills, payment status
          and receipts.
        </p>
      </div>

      {/* Financial statistics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.label}
              type="button"
              disabled={loading || !!error}
              aria-pressed={status === item.filter}
              className={`${panel} text-left ${
                status === item.filter
                  ? 'ring-2 ring-[#4295A1]'
                  : ''
              }`}
              onClick={() => {
                setStatus(item.filter);
                setPage(1);
              }}
            >

              <div className="mb-4 flex items-center justify-between gap-3">

                <p className="text-sm opacity-70">
                  {item.label}
                </p>

                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.background}`}
                >
                  <Icon
                    size={22}
                    className={item.color}
                  />
                </div>
              </div>

              <p className="text-2xl font-bold">
                {loading || error
                  ? '—'
                  : money(item.amount)}
              </p>

              <p className="mt-2 text-xs opacity-60">
                {loading || error ? '—' : item.count}
                {' '}
                {item.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Information notice */}

      <div className="flex items-start gap-3 rounded-xl bg-[#DBEFED] p-4 text-sm text-[#245B63] dark:bg-[#263F46] dark:text-[#80C5CD]">

        <ShieldCheck
          size={21}
          className="shrink-0"
        />

        <p>
          Payments are recorded by the hospital billing
          desk. Receipts are available after payment has
          been recorded. Online payment is not available
          through this portal.
        </p>
      </div>

      {/* Bills section */}

      <section className={panel}>

        <div className="mb-5 grid gap-3 sm:grid-cols-2">

          <div className="relative">

            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50"
            />

            <input
              aria-label="Search bills"
              className={`${input} pl-10`}
              placeholder="Search doctor or bill number"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            aria-label="Payment status"
            className={input}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">
              All Payment Statuses
            </option>

            <option value="pending">
              Pending
            </option>

            <option value="paid">
              Paid
            </option>
          </select>
        </div>

        {/* Loading and error states */}

        {loading && (
          <p
            role="status"
            className="py-12 text-center opacity-70"
          >
            Loading your bills...
          </p>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="space-y-3 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-200"
          >
            <p>{error}</p>

            <Button
              variant="outline"
              onClick={refresh}
            >
              Try Again
            </Button>
          </div>
        )}

        {/* Empty state */}

        {!loading &&
          !error &&
          !visibleBills.length && (
            <div className="py-12 text-center">

              <Receipt
                size={44}
                className="mx-auto mb-4 text-[#4295A1]"
              />

              <h2 className="font-semibold">
                No bills found
              </h2>

              <p className="mt-2 text-sm opacity-70">
                {bills.length
                  ? 'Try changing your search or filters.'
                  : 'Your hospital bills will appear here once they are generated.'}
              </p>

              {bills.length > 0 && (
                <div className="mt-4">

                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch('');
                      setStatus('');
                      setPage(1);
                    }}
                  >
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          )}

        {/* Bill cards */}

        {!loading && !error && (
          <div className="grid gap-4 xl:grid-cols-2">

            {visibleBills.map((bill) => (
              <article
                key={bill.id}
                className="space-y-4 rounded-xl border border-[#E5E7EB] p-4 dark:border-[#30434D]"
              >

                <div className="flex items-start justify-between gap-3">

                  <div className="flex items-center gap-3">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DBEFED] text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
                      <FileText size={22} />
                    </div>

                    <div>
                      <h2 className="font-semibold">
                        Bill #{bill.id}
                      </h2>

                      <p className="text-sm opacity-70">
                        Dr. {bill.doctor_name}
                      </p>
                    </div>
                  </div>

                  <StatusBadge
                    status={bill.payment_status}
                  />
                </div>

                <div className="flex items-center gap-2 text-sm opacity-70">

                  <CalendarDays size={16} />

                  {formatDateIN(
                    bill.appointment_date
                  )}
                </div>

                <div className="border-t border-[#E5E7EB] pt-4 dark:border-[#30434D]">

                  <FeeBreakdown bill={bill} />
                </div>

                {bill.payment_status === 'pending' && (
                  <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                    Payment pending. Please contact
                    the hospital billing desk.
                  </p>
                )}

                <div className="flex flex-wrap gap-2">

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      openBill(bill.id)
                    }
                  >
                    View Details
                  </Button>

                  {bill.payment_status === 'paid' && (
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        openBill(
                          bill.id,
                          'receipt'
                        )
                      }
                    >
                      <Receipt size={16} />
                      View Receipt
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Pagination */}

        {!loading && !error && filtered.length > 0 && (
          <div className="mt-5 flex items-center justify-between gap-3">

            <Button
              size="sm"
              variant="outline"
              disabled={currentPage === 1}
              onClick={() =>
                setPage(currentPage - 1)
              }
            >
              Previous
            </Button>

            <span className="text-sm opacity-70">
              Page {currentPage} of {totalPages}
            </span>

            <Button
              size="sm"
              variant="outline"
              disabled={currentPage === totalPages}
              onClick={() =>
                setPage(currentPage + 1)
              }
            >
              Next
            </Button>
          </div>
        )}
      </section>

      {/* Bill and receipt modal */}

      <Modal
        open={!!mode}
        title={
          mode === 'receipt'
            ? 'Payment Receipt'
            : 'Bill Details'
        }
        size="lg"
        onClose={closeModal}
        disableClose={busy}
      >

        {busy && (
          <p role="status" className="py-8 text-center">
            Loading details...
          </p>
        )}

        {modalError && (
          <div className="space-y-4">

            <p
              role="alert"
              className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-200"
            >
              {modalError}
            </p>

            <Button
              variant="outline"
              onClick={closeModal}
            >
              Close
            </Button>
          </div>
        )}

        {/* Read-only bill details */}

        {!busy &&
          !modalError &&
          selected &&
          mode === 'details' && (
            <div className="space-y-5">

              <div className="flex items-center justify-between gap-3">

                <h3 className="text-lg font-semibold">
                  Bill #{selected.id}
                </h3>

                <StatusBadge
                  status={selected.payment_status}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">

                <DetailField
                  label="Patient"
                  value={selected.patient_name}
                />

                <DetailField
                  label="Patient ID"
                  value={selected.patient_code}
                />

                <DetailField
                  label="Doctor"
                  value={selected.doctor_name}
                />

                <DetailField
                  label="Appointment ID"
                  value={`#${selected.appointment}`}
                />

                <DetailField
                  label="Appointment Date"
                  value={formatDateIN(
                    selected.appointment_date
                  )}
                />

                <DetailField
                  label="Created By"
                  value={selected.created_by_name}
                />

                <DetailField
                  label="Bill Created"
                  value={formatPaidAt(
                    selected.created_at
                  )}
                />

                {selected.payment_status === 'paid' && (
                  <DetailField
                    label="Paid At (IST)"
                    value={formatPaidAt(
                      selected.paid_at
                    )}
                  />
                )}
              </div>

              <div className="rounded-xl bg-[#F4F4F5] p-4 dark:bg-[#263640]">

                <FeeBreakdown bill={selected} />
              </div>

              {selected.payment_status === 'pending' && (
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                  Your payment is pending.
                  A receipt will be available after
                  payment is recorded by the hospital.
                </p>
              )}

              <div className="flex flex-wrap gap-3">

                <Button
                  variant="outline"
                  onClick={closeModal}
                >
                  Close
                </Button>

                {selected.payment_status === 'paid' && (
                  <Button
                    onClick={() =>
                      openBill(
                        selected.id,
                        'receipt'
                      )
                    }
                  >
                    <Receipt size={17} />
                    View Receipt
                  </Button>
                )}
              </div>
            </div>
          )}

        {/* Paid receipt */}

        {!busy &&
          !modalError &&
          selected &&
          mode === 'receipt' && (
            <div className="space-y-5">

              <PaymentReceipt receipt={selected} />

              <div className="flex flex-wrap gap-3">

                <Button
                  variant="outline"
                  onClick={closeModal}
                >
                  Close
                </Button>

                <Button
                  onClick={() => window.print()}
                >
                  <Printer size={17} />
                  Print / Save PDF
                </Button>
              </div>
            </div>
          )}
      </Modal>
    </div>
  );
}
