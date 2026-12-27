
import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  ClipboardList,
  Pill,
  CalendarDays,
  Stethoscope,
  Search,
  FileText,
  ShieldCheck,
} from 'lucide-react';

import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';

import {
  listConsultations,
  getConsultation,
} from '../../api/consultationsApi';

import {
  listPrescriptions,
  getPrescription,
} from '../../api/prescriptionsApi';

import { formatDateIN } from '../../utils/format';
import { parseApiError } from '../../utils/errors';

const panel =
  'rounded-2xl border border-[#E5E7EB] bg-white p-5 dark:border-[#30434D] dark:bg-[#1B2933]';

const input =
  'w-full rounded-xl border border-[#E5E7EB] bg-[#F4F4F5] p-3 text-sm outline-none focus:border-[#4295A1] dark:border-[#30434D] dark:bg-[#263640]';

function errorText(error) {
  const parsed = parseApiError(error);

  return parsed.message || 'Unable to load medical records.';
}

function RecordField({ label, value }) {
  return (
    <div>
      <p className="mb-1 text-sm font-medium opacity-60">
        {label}
      </p>

      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
        {value || 'Not provided'}
      </p>
    </div>
  );
}

function MedicineCard({ medicine, index }) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] p-4 dark:border-[#30434D]">

      <div className="mb-4 flex items-center gap-3">

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DBEFED] text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
          <Pill size={20} />
        </div>

        <div>
          <p className="text-xs opacity-60">
            Medicine {index + 1}
          </p>

          <h3 className="break-words font-semibold">
            {medicine.medicine_name}
          </h3>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">

        <RecordField
          label="Dosage"
          value={medicine.dosage}
        />

        <RecordField
          label="Frequency"
          value={medicine.frequency}
        />

        <RecordField
          label="Duration"
          value={
            medicine.duration_days != null
              ? `${medicine.duration_days} days`
              : null
          }
        />
      </div>

      {medicine.instructions && (
        <div className="mt-4 rounded-lg bg-[#F4F4F5] p-3 dark:bg-[#263640]">
          <RecordField
            label="Instructions"
            value={medicine.instructions}
          />
        </div>
      )}
    </div>
  );
}

export default function PatientMedicalRecordsPage() {
  const [params, setParams] = useSearchParams();

  const [tab, setTab] = useState(
    params.get('tab') === 'prescriptions'
      ? 'prescriptions'
      : 'consultations'
  );

  const [consultations, setConsultations] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState('');
  const [detailError, setDetailError] = useState('');

  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState('');

  // Fetch only records belonging to the authenticated patient.

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [consultationResponse, prescriptionResponse] =
        await Promise.all([
          listConsultations(),
          listPrescriptions(),
        ]);

      setConsultations(consultationResponse.data);
      setPrescriptions(prescriptionResponse.data);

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

  function changeTab(value) {
    setTab(value);
    setSearch('');
    setPage(1);
    setParams({ tab: value }, { replace: true });
  }

  // Retrieve individual record details.

  const openRecord = useCallback(async (type, id) => {
    setBusy(true);
    setDetailError('');
    setSelected(null);
    setMode(type);

    try {
      const response =
        type === 'consultation'
          ? await getConsultation(id)
          : await getPrescription(id);

      setSelected(response.data);

    } catch (err) {
      setDetailError(errorText(err));
    } finally {
      setBusy(false);
    }
  }, []);

  // Support links from appointments and dashboard.

  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading || error || busy) return;

      const appointmentId = params.get('appointment');
      const prescriptionId = params.get('prescription');

      if (!appointmentId && !prescriptionId) return;

      if (prescriptionId) {
        const match = prescriptions.find(
          (item) => String(item.id) === prescriptionId
        );

        setParams(
          { tab: 'prescriptions' },
          { replace: true }
        );

        setTab('prescriptions');

        if (match) {
          openRecord('prescription', match.id);
        } else {
          setDetailError('Prescription not found.');
          setSelected(null);
          setMode('prescription');
        }

        return;
      }

      const match = consultations.find(
        (item) =>
          String(item.appointment) === appointmentId
      );

      setParams(
        { tab: 'consultations' },
        { replace: true }
      );

      setTab('consultations');

      if (match) {
        openRecord('consultation', match.id);
      } else {
        setDetailError(
          'No completed medical record is available for this appointment.'
        );

        setSelected(null);
        setMode('consultation');
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [
    loading,
    error,
    busy,
    params,
    consultations,
    prescriptions,
    setParams,
    openRecord,
  ]);

  function closeModal() {
    if (busy) return;

    setSelected(null);
    setMode('');
    setDetailError('');
  }

  function findPrescription(consultationId) {
    return prescriptions.find(
      (item) =>
        String(item.consultation) ===
        String(consultationId)
    );
  }

  function prescriptionDate(prescription) {
    const consultation = consultations.find(
      (item) =>
        String(item.id) ===
        String(prescription.consultation)
    );

    return consultation?.appointment_date || null;
  }

  // Search and pagination.

  const records =
    tab === 'consultations'
      ? consultations
      : prescriptions;

  const query = search.trim().toLowerCase();

  const filtered = records.filter((item) => {
    const values =
      tab === 'consultations'
        ? [
            item.doctor_name,
            item.diagnosis,
            item.symptoms,
            item.treatment_plan,
          ]
        : [
            item.doctor_name,
            ...(item.items || []).map(
              (medicine) => medicine.medicine_name
            ),
          ];

    return values.some((value) =>
      String(value || '').toLowerCase().includes(query)
    );
  });

  const pageSize = 6;

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleRecords = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="space-y-6">

      {/* Page heading */}

      <div>
        <h1 className="text-2xl font-bold">
          Medical Records
        </h1>

        <p className="mt-1 text-sm opacity-70">
          Access your consultation history and
          prescriptions in one place.
        </p>
      </div>

      {/* Statistics */}

      <div className="grid gap-4 sm:grid-cols-2">

        <button
          type="button"
          onClick={() => changeTab('consultations')}
          aria-pressed={tab === 'consultations'}
          className={`${panel} text-left ${
            tab === 'consultations'
              ? 'ring-2 ring-[#4295A1]'
              : ''
          }`}
        >
          <div className="flex items-center gap-4">

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#DBEFED] text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
              <ClipboardList size={24} />
            </div>

            <div>
              <p className="text-sm opacity-70">
                Consultations
              </p>

              <p className="text-2xl font-bold">
                {loading || error
                  ? '—'
                  : consultations.length}
              </p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => changeTab('prescriptions')}
          aria-pressed={tab === 'prescriptions'}
          className={`${panel} text-left ${
            tab === 'prescriptions'
              ? 'ring-2 ring-[#4295A1]'
              : ''
          }`}
        >
          <div className="flex items-center gap-4">

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
              <Pill size={24} />
            </div>

            <div>
              <p className="text-sm opacity-70">
                Prescriptions
              </p>

              <p className="text-2xl font-bold">
                {loading || error
                  ? '—'
                  : prescriptions.length}
              </p>
            </div>
          </div>
        </button>
      </div>

      {/* Privacy notice */}

      <div className="flex items-start gap-3 rounded-xl bg-[#DBEFED] p-4 text-sm text-[#245B63] dark:bg-[#263F46] dark:text-[#80C5CD]">

        <ShieldCheck
          size={21}
          className="shrink-0"
        />

        <p>
          This page contains your personal medical records.
          Only records from completed appointments are
          available here.
        </p>
      </div>

      {/* Tabs and search */}

      <section className={panel}>

        <div className="mb-5 flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-4 dark:border-[#30434D]">

          {[
            {
              value: 'consultations',
              label: 'Consultations',
              icon: ClipboardList,
            },
            {
              value: 'prescriptions',
              label: 'Prescriptions',
              icon: Pill,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={tab === item.value}
                onClick={() => changeTab(item.value)}
                className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
                  tab === item.value
                    ? 'bg-[#4295A1] text-white'
                    : 'bg-[#F4F4F5] dark:bg-[#263640]'
                }`}
              >
                <Icon size={17} />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="relative mb-5">

          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50"
          />

          <input
            aria-label="Search medical records"
            className={`${input} pl-10`}
            value={search}
            placeholder={
              tab === 'consultations'
                ? 'Search doctor, symptoms or diagnosis'
                : 'Search doctor or medicine'
            }
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        {loading && (
          <p
            role="status"
            className="py-12 text-center opacity-70"
          >
            Loading medical records...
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

        {!loading &&
          !error &&
          !visibleRecords.length && (
            <div className="py-12 text-center">

              <FileText
                size={44}
                className="mx-auto mb-4 text-[#4295A1]"
              />

              <h2 className="font-semibold">
                No {tab} found
              </h2>

              <p className="mt-2 text-sm opacity-70">
                {search
                  ? 'Try another search.'
                  : 'Your medical records will appear here after your consultation is completed.'}
              </p>

              {search && (
                <div className="mt-4">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                  >
                    Clear Search
                  </Button>
                </div>
              )}
            </div>
          )}

        {/* Consultation cards */}

        {!loading &&
          !error &&
          tab === 'consultations' && (
            <div className="grid gap-4 xl:grid-cols-2">

              {visibleRecords.map((item) => {
                const prescription =
                  findPrescription(item.id);

                return (
                  <article
                    key={item.id}
                    className="space-y-4 rounded-xl border border-[#E5E7EB] p-4 dark:border-[#30434D]"
                  >

                    <div className="flex items-start justify-between gap-3">

                      <div className="flex items-center gap-3">

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DBEFED] text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
                          <Stethoscope size={22} />
                        </div>

                        <div>
                          <h2 className="font-semibold">
                            Dr. {item.doctor_name}
                          </h2>

                          <p className="text-xs opacity-60">
                            Consultation #{item.id}
                          </p>
                        </div>
                      </div>

                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        Completed
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm opacity-70">
                      <CalendarDays size={16} />

                      {formatDateIN(
                        item.appointment_date
                      )}
                    </div>

                    <div className="border-t border-[#E5E7EB] pt-4 dark:border-[#30434D]">

                      <p className="mb-1 text-xs opacity-60">
                        Diagnosis
                      </p>

                      <p className="line-clamp-3 break-words text-sm font-medium">
                        {item.diagnosis || 'Not provided'}
                      </p>
                    </div>

                    <RecordField
                      label="Follow-up Date"
                      value={
                        item.follow_up_date
                          ? formatDateIN(
                              item.follow_up_date
                            )
                          : 'No follow-up scheduled'
                      }
                    />

                    <div className="flex flex-wrap gap-2">

                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          openRecord(
                            'consultation',
                            item.id
                          )
                        }
                      >
                        View Details
                      </Button>

                      {prescription && (
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            openRecord(
                              'prescription',
                              prescription.id
                            )
                          }
                        >
                          <Pill size={16} />
                          View Prescription
                        </Button>
                      )}
                    </div>

                    {!prescription && (
                      <p className="text-xs opacity-60">
                        No prescription issued.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}

        {/* Prescription cards */}

        {!loading &&
          !error &&
          tab === 'prescriptions' && (
            <div className="grid gap-4 xl:grid-cols-2">

              {visibleRecords.map((item) => {
                const date = prescriptionDate(item);

                return (
                  <article
                    key={item.id}
                    className="space-y-4 rounded-xl border border-[#E5E7EB] p-4 dark:border-[#30434D]"
                  >

                    <div className="flex items-center gap-3">

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
                        <Pill size={22} />
                      </div>

                      <div>
                        <h2 className="font-semibold">
                          Prescription #{item.id}
                        </h2>

                        <p className="text-sm opacity-70">
                          Dr. {item.doctor_name}
                        </p>
                      </div>
                    </div>

                    {date && (
                      <div className="flex items-center gap-2 text-sm opacity-70">
                        <CalendarDays size={16} />
                        {formatDateIN(date)}
                      </div>
                    )}

                    <div className="space-y-2 rounded-xl bg-[#F4F4F5] p-3 dark:bg-[#263640]">

                      <p className="text-xs font-semibold opacity-60">
                        Prescribed Medicines (
                        {item.items?.length || 0})
                      </p>

                      {(item.items || [])
                        .slice(0, 3)
                        .map((medicine, index) => (
                          <p
                            key={medicine.id || index}
                            className="break-words text-sm"
                          >
                            {medicine.medicine_name}
                          </p>
                        ))}

                      {(item.items?.length || 0) > 3 && (
                        <p className="text-xs opacity-60">
                          + {item.items.length - 3} more
                        </p>
                      )}
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        openRecord(
                          'prescription',
                          item.id
                        )
                      }
                    >
                      View Prescription
                    </Button>
                  </article>
                );
              })}
            </div>
          )}

        {/* Pagination */}

        {!loading && !error && filtered.length > 0 && (
          <div className="mt-5 flex items-center justify-between gap-3">

            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              Previous
            </Button>

            <span className="text-sm opacity-70">
              Page {currentPage} of {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </section>

      {/* Read-only medical record details */}

      <Modal
        open={!!mode}
        title={
          mode === 'consultation'
            ? 'Consultation Details'
            : 'Prescription Details'
        }
        size="lg"
        onClose={closeModal}
        disableClose={busy}
      >

        {busy && (
          <p role="status" className="py-8 text-center">
            Loading record...
          </p>
        )}

        {detailError && (
          <div className="space-y-4">

            <p
              role="alert"
              className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-200"
            >
              {detailError}
            </p>

            <Button
              variant="outline"
              onClick={closeModal}
              disabled={busy}
            >
              Close
            </Button>
          </div>
        )}

        {/* Consultation detail */}

        {!busy &&
          !detailError &&
          selected &&
          mode === 'consultation' && (
            <div className="space-y-5">

              <div className="rounded-xl bg-[#DBEFED] p-4 text-[#245B63] dark:bg-[#263F46] dark:text-[#80C5CD]">

                <h3 className="text-lg font-semibold">
                  Dr. {selected.doctor_name}
                </h3>

                <p className="mt-1 text-sm">
                  {formatDateIN(
                    selected.appointment_date
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">

                <RecordField
                  label="Patient"
                  value={selected.patient_name}
                />

                <RecordField
                  label="Patient ID"
                  value={selected.patient_code}
                />

                <RecordField
                  label="Consultation ID"
                  value={`#${selected.id}`}
                />

                <RecordField
                  label="Appointment ID"
                  value={`#${selected.appointment}`}
                />
              </div>

              <div className="space-y-5 border-t border-[#E5E7EB] pt-5 dark:border-[#30434D]">

                <RecordField
                  label="Symptoms"
                  value={selected.symptoms}
                />

                <RecordField
                  label="Diagnosis"
                  value={selected.diagnosis}
                />

                <RecordField
                  label="Treatment Plan"
                  value={selected.treatment_plan}
                />

                <RecordField
                  label="Follow-up Date"
                  value={
                    selected.follow_up_date
                      ? formatDateIN(
                          selected.follow_up_date
                        )
                      : 'No follow-up scheduled'
                  }
                />
              </div>

              <div className="flex flex-wrap gap-3">

                <Button
                  variant="outline"
                  onClick={closeModal}
                >
                  Close
                </Button>

                {findPrescription(selected.id) && (
                  <Button
                    onClick={() =>
                      openRecord(
                        'prescription',
                        findPrescription(selected.id).id
                      )
                    }
                  >
                    <Pill size={17} />
                    View Prescription
                  </Button>
                )}
              </div>
            </div>
          )}

        {/* Prescription detail */}

        {!busy &&
          !detailError &&
          selected &&
          mode === 'prescription' && (
            <div className="space-y-5">

              <div className="rounded-xl bg-[#DBEFED] p-4 text-[#245B63] dark:bg-[#263F46] dark:text-[#80C5CD]">

                <h3 className="text-lg font-semibold">
                  Prescription #{selected.id}
                </h3>

                <p className="mt-1 text-sm">
                  Dr. {selected.doctor_name}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">

                <RecordField
                  label="Patient"
                  value={selected.patient_name}
                />

                <RecordField
                  label="Patient ID"
                  value={selected.patient_code}
                />

                <RecordField
                  label="Consultation ID"
                  value={`#${selected.consultation}`}
                />

                <RecordField
                  label="Appointment ID"
                  value={`#${selected.appointment_id}`}
                />
              </div>

              <div className="space-y-3">

                <h3 className="font-semibold">
                  Prescribed Medicines (
                  {selected.items?.length || 0})
                </h3>

                {(selected.items || []).map(
                  (medicine, index) => (
                    <MedicineCard
                      key={medicine.id || index}
                      medicine={medicine}
                      index={index}
                    />
                  )
                )}

                {!selected.items?.length && (
                  <p className="text-sm opacity-70">
                    No medicines recorded.
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-[#F4F4F5] p-4 dark:bg-[#263640]">

                <RecordField
                  label="General Instructions"
                  value={selected.instructions}
                />
              </div>

              <p className="text-xs leading-relaxed opacity-70">
                Follow your doctor's instructions.
                Contact your healthcare provider if you
                have questions about your prescription.
              </p>

              <div className="flex flex-wrap gap-3">

                <Button
                  variant="outline"
                  onClick={closeModal}
                >
                  Close
                </Button>

                {consultations.some(
                  (item) =>
                    String(item.id) ===
                    String(selected.consultation)
                ) && (
                  <Button
                    onClick={() =>
                      openRecord(
                        'consultation',
                        selected.consultation
                      )
                    }
                  >
                    View Consultation
                  </Button>
                )}
              </div>
            </div>
          )}
      </Modal>
    </div>
  );
}
