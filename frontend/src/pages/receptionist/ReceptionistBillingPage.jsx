
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import {
  listBills,
  getBill,
  createBill,
  updateBill,
  payBill,
  getBillReceipt,
} from '../../api/billingApi';
import { listAppointments } from '../../api/appointmentsApi';
import {
  formatCurrencyINR as money,
  formatDateIN,
} from '../../utils/format';
import { parseApiError } from '../../utils/errors';

const panel =
  'rounded-2xl border border-[#E5E7EB] bg-white p-5 dark:border-[#30434D] dark:bg-[#1B2933]';

const input =
  'w-full rounded-xl border border-[#E5E7EB] bg-[#F4F4F5] p-3 dark:border-[#30434D] dark:bg-[#263640]';

const emptyFees = {
  medicine_fee: '0',
  lab_fee: '0',
};

function errorText(error) {
  const parsed = parseApiError(error);

  return [
    parsed.message,
    ...Object.entries(parsed.fieldErrors || {}).map(
      ([key, value]) => `${key}: ${value}`
    ),
  ].join(' ');
}

function BillInfo({ bill }) {
  const details = [
    ['Bill ID', bill.id],
    ['Patient', bill.patient_name],
    ['Patient ID', bill.patient_code],
    ['Doctor', bill.doctor_name],
    ['Appointment', bill.appointment],
    ['Visit Date', formatDateIN(bill.appointment_date)],
    ['Recorded By', bill.created_by_name],
    [
      'Paid At',
      bill.paid_at
        ? new Date(bill.paid_at).toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
          })
        : '—',
    ],
  ];

  const amounts = [
    ['Consultation Fee', bill.consultation_fee],
    ['Medicine Fee', bill.medicine_fee],
    ['Lab Fee', bill.lab_fee],
    ['Total Amount', bill.total_amount],
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 text-sm">
        {details.map(([label, value]) => (
          <div key={label}>
            <p className="opacity-60">{label}</p>
            <p className="font-semibold break-words">{value}</p>
          </div>
        ))}
      </div>

      <StatusBadge status={bill.payment_status} />

      <div className="space-y-3">
        {amounts.map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between gap-4 border-b border-gray-200 pb-3 dark:border-[#30434D]"
          >
            <span>{label}</span>
            <strong>{money(value)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReceptionistBillingPage() {
  const [params, setParams] = useSearchParams();

  const [bills, setBills] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalError, setModalError] = useState('');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);

  const [mode, setMode] = useState('');
  const [selected, setSelected] = useState(null);
  const [appointment, setAppointment] = useState('');
  const [fees, setFees] = useState(emptyFees);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [billResponse, appointmentResponse] =
        await Promise.all([
          listBills(),
          listAppointments({ status: 'completed' }),
        ]);

      setBills(billResponse.data);
      setAppointments(appointmentResponse.data);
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

  const eligible = useMemo(() => appointments.filter(
    (item) =>
      item.status === 'completed' &&
      !bills.some((bill) => bill.appointment === item.id)
  ), [appointments, bills]);

  const openCreate = useCallback((id = '') => {
    setSelected(null);
    setAppointment(String(id));
    setFees({ ...emptyFees });
    setModalError('');
    setMode('create');
  }, []);

  const openBill = useCallback(async (id, nextMode = 'view') => {
    if (busy) return;

    setBusy(true);
    setModalError('');
    setError('');

    try {
      const response =
        nextMode === 'receipt'
          ? await getBillReceipt(id)
          : await getBill(id);

      setSelected(response.data);

      setFees({
        medicine_fee: response.data.medicine_fee,
        lab_fee: response.data.lab_fee,
      });

      setMode(nextMode);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }, [busy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading || error || busy) return;

      const viewId = params.get('view');
      const createFor = params.get('createFor');

      if (viewId) {
        setParams({}, { replace: true });
        openBill(viewId);
      } else if (createFor) {
        setParams({}, { replace: true });

        const existing = bills.find(
          (bill) => String(bill.appointment) === createFor
        );

        if (existing) {
          openBill(existing.id);
        } else if (
          eligible.some((item) => String(item.id) === createFor)
        ) {
          openCreate(createFor);
        } else {
          setError('This appointment is not eligible for billing.');
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [loading, error, busy, params, bills, eligible, setParams, openBill, openCreate]);

  function closeModal() {
    if (busy) return;

    setMode('');
    setSelected(null);
    setModalError('');
  }

  async function saveBill(event) {
    event.preventDefault();

    if (busy) return;

    setModalError('');

    if (
      mode === 'create' &&
      !eligible.some(
        (item) => String(item.id) === appointment
      )
    ) {
      setModalError('Select an eligible completed appointment.');
      return;
    }

    if (
      Object.values(fees).some(
        (value) =>
          !/^\d{1,8}(\.\d{1,2})?$/.test(String(value))
      )
    ) {
      setModalError('Enter valid non-negative monetary amounts.');
      return;
    }

    setBusy(true);

    try {
      const response =
        mode === 'create'
          ? await createBill({
              appointment: Number(appointment),
              ...fees,
            })
          : await updateBill(selected.id, fees);

      setSelected(response.data);
      setMode('view');
      setNotice(response.message || 'Bill saved successfully.');

      await refresh();
    } catch (err) {
      setModalError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function recordPayment() {
    if (busy || selected?.payment_status !== 'pending') {
      return;
    }

    setBusy(true);
    setModalError('');

    try {
      const response = await payBill(selected.id);

      setSelected(response.data);
      setMode('view');
      setNotice('Payment recorded successfully.');

      await refresh();
    } catch (err) {
      setModalError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const filtered = bills.filter(
    (bill) =>
      (!filter || bill.payment_status === filter) &&
      [
        bill.patient_name,
        bill.patient_code,
        bill.doctor_name,
        String(bill.id),
      ].some((value) =>
        String(value || '')
          .toLowerCase()
          .includes(search.toLowerCase().trim())
      )
  );

  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const current = Math.min(page, pages);

  return (
    <div className="space-y-6">
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 18mm;
          }

          body * {
            visibility: hidden !important;
          }

          #medora-receipt,
          #medora-receipt * {
            visibility: visible !important;
            color: #111 !important;
            background: white !important;
          }

          #medora-receipt {
            position: absolute !important;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0;
          }

          body, html {
            overflow: visible !important;
            background: white !important;
          }

          body:has(#medora-receipt)
          *:has(#medora-receipt) {
            overflow: visible !important;
            max-height: none !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* Page heading */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Billing</h1>

          <p className="text-sm opacity-70">
            Manage completed visit bills, payments and receipts.
          </p>
        </div>

        <Button
          disabled={loading || busy || !!error}
          onClick={() => openCreate()}
        >
          Create Bill
        </Button>
      </div>

      {/* Notifications */}

      {notice && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-3 text-emerald-800"
        >
          {notice}
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 p-3 text-rose-800"
        >
          {error}

          <Button
            variant="outline"
            size="sm"
            onClick={refresh}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Statistics */}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ['Total Bills', bills.length],
          [
            'Pending Bills',
            bills.filter(
              (bill) => bill.payment_status === 'pending'
            ).length,
          ],
          [
            'Paid Bills',
            bills.filter(
              (bill) => bill.payment_status === 'paid'
            ).length,
          ],
        ].map(([label, value]) => (
          <div className={panel} key={label}>
            <p className="text-sm opacity-70">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      {/* Billing table */}

      <section className={panel}>
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <input
            aria-label="Search bills"
            className={input}
            placeholder="Search patient, doctor or bill ID"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />

          <select
            aria-label="Payment status"
            className={input}
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All Payment Statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </select>
        </div>

        {loading ? (
          <p>Loading bills...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {[
                    'Bill',
                    'Patient',
                    'Doctor',
                    'Total',
                    'Status',
                    'Actions',
                  ].map((heading) => (
                    <th key={heading} className="p-3">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filtered
                  .slice((current - 1) * 10, current * 10)
                  .map((bill) => (
                    <tr
                      key={bill.id}
                      className="border-t border-gray-200 dark:border-[#30434D]"
                    >
                      <td className="p-3">#{bill.id}</td>

                      <td className="p-3">
                        {bill.patient_name}
                        <p className="opacity-70">
                          {bill.patient_code}
                        </p>
                      </td>

                      <td className="p-3">
                        {bill.doctor_name}
                      </td>

                      <td className="p-3 font-semibold">
                        {money(bill.total_amount)}
                      </td>

                      <td className="p-3">
                        <StatusBadge
                          status={bill.payment_status}
                        />
                      </td>

                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => openBill(bill.id)}
                          >
                            View
                          </Button>

                          {bill.payment_status === 'paid' && (
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                openBill(bill.id, 'receipt')
                              }
                            >
                              Receipt
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>

            {!filtered.length && (
              <p className="p-6 text-center opacity-70">
                No bills found.
              </p>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between">
          <Button
            size="sm"
            variant="outline"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            Previous
          </Button>

          <span className="text-sm">
            Page {current} of {pages}
          </span>

          <Button
            size="sm"
            variant="outline"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
          >
            Next
          </Button>
        </div>
      </section>

      {/* Billing modal */}

      <Modal
        open={!!mode}
        title={
          {
            create: 'Create Bill',
            edit: 'Edit Pending Bill',
            view: 'Bill Details',
            pay: 'Record Payment',
            receipt: 'Payment Receipt',
          }[mode]
        }
        size="lg"
        onClose={closeModal}
        disableClose={busy}
      >
        {modalError && (
          <p
            role="alert"
            className="mb-4 rounded-xl bg-rose-50 p-3 text-rose-800"
          >
            {modalError}
          </p>
        )}

        {/* Create and edit bill */}

        {(mode === 'create' || mode === 'edit') && (
          <form className="space-y-4" onSubmit={saveBill}>
            {mode === 'create' ? (
              <label className="block">
                Completed Appointment

                <select
                  required
                  className={input}
                  value={appointment}
                  onChange={(event) =>
                    setAppointment(event.target.value)
                  }
                >
                  <option value="">Select appointment</option>

                  {eligible.map((item) => (
                    <option key={item.id} value={item.id}>
                      #{item.id} · {item.patient_name} ·{' '}
                      {item.doctor_name} ·{' '}
                      {formatDateIN(item.appointment_date)}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p>
                Consultation Fee:{' '}
                {money(selected.consultation_fee)}
                {' '}(Read-only)
              </p>
            )}

            <p className="text-sm opacity-70">
              {mode === 'create'
                ? 'The backend calculates the consultation fee and final total.'
                : 'Only medicine and lab fees can be changed.'}
            </p>

            {[
              ['Medicine Fee', 'medicine_fee'],
              ['Lab Fee', 'lab_fee'],
            ].map(([label, key]) => (
              <label className="block" key={key}>
                {label} (₹)

                <input
                  required
                  type="number"
                  min="0"
                  max="99999999.99"
                  step="0.01"
                  className={input}
                  value={fees[key]}
                  onChange={(event) =>
                    setFees((previous) => ({
                      ...previous,
                      [key]: event.target.value,
                    }))
                  }
                />
              </label>
            ))}

            <Button
              type="submit"
              loading={busy}
              disabled={
                busy ||
                (mode === 'create' && !eligible.length)
              }
            >
              Save Bill
            </Button>
          </form>
        )}

        {/* Bill details */}

        {mode === 'view' && selected && (
          <>
            <BillInfo bill={selected} />

            <div className="mt-5 flex flex-wrap gap-2">
              {selected.payment_status === 'pending' ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setModalError('');

                      setFees({
                        medicine_fee: selected.medicine_fee,
                        lab_fee: selected.lab_fee,
                      });

                      setMode('edit');
                    }}
                  >
                    Edit Fees
                  </Button>

                  <Button
                    onClick={() => {
                      setModalError('');
                      setMode('pay');
                    }}
                  >
                    Mark as Paid
                  </Button>
                </>
              ) : (
                <Button
                  disabled={busy}
                  onClick={() =>
                    openBill(selected.id, 'receipt')
                  }
                >
                  View Receipt
                </Button>
              )}
            </div>
          </>
        )}

        {/* Payment confirmation */}

        {mode === 'pay' && selected && (
          <div className="space-y-4">
            <p>
              Confirm that {money(selected.total_amount)} has
              already been received from {selected.patient_name}.
            </p>

            <p className="text-sm opacity-70">
              This action records a received payment. It does
              not transfer money. Paid bills cannot be edited.
            </p>

            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => setMode('view')}
              >
                Back
              </Button>

              <Button
                loading={busy}
                disabled={busy}
                onClick={recordPayment}
              >
                Confirm Payment
              </Button>
            </div>
          </div>
        )}

        {/* Printable receipt */}

        {mode === 'receipt' && selected && (
          <>
            <article
              id="medora-receipt"
              className="rounded-xl bg-white p-6 text-[#222222]"
            >
              <header className="mb-6 border-b border-gray-300 pb-4">
                <h2 className="text-3xl font-bold text-[#317781]">
                  Medora
                </h2>

                <p>Hospital Management System</p>

                <h3 className="mt-4 text-xl font-bold">
                  Payment Receipt
                </h3>

                <p>{selected.receipt_number}</p>
              </header>

              <BillInfo bill={selected} />

              <p className="mt-5 text-sm">
                Payment recorded successfully. This is a payment
                receipt, not a tax invoice.
              </p>
            </article>

            <div className="mt-4">
              <Button onClick={() => window.print()}>
                Print / Save as PDF
              </Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
