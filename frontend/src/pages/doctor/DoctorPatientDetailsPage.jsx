import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  ClipboardList,
  Pill,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import ErrorAlert from '../../components/common/ErrorAlert';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { listAppointments } from '../../api/appointmentsApi';
import { getDoctorPatientDetail } from '../../api/patientsApi';
import { parseApiError } from '../../utils/errors';
import { formatDateIN } from '../../utils/format';

function formatGender(value) {
  if (!value) return '—';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function DoctorPatientDetailsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialPatientId = searchParams.get('patient') || '';

  const [confirmedAppointments, setConfirmedAppointments] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [patientsError, setPatientsError] = useState('');

  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId);
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(() => Boolean(initialPatientId));
  const [detailError, setDetailError] = useState('');
  const [accessRestricted, setAccessRestricted] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const reload = useCallback(() => {
    if (selectedPatientId) {
      setLoadingDetail(true);
      setDetailError('');
      setAccessRestricted(false);
    }
    setRefreshTick((tick) => tick + 1);
  }, [selectedPatientId]);

  // Load eligible patients strictly from this doctor's confirmed appointments
  useEffect(() => {
    let active = true;
    listAppointments({ status: 'confirmed' })
      .then((response) => {
        if (!active) return;
        const rows = Array.isArray(response?.data) ? response.data : [];
        setConfirmedAppointments(rows);
        setPatientsError('');

        if (!initialPatientId && rows.length > 0) {
          setSelectedPatientId((current) => current || String(rows[0].patient));
        }
      })
      .catch((err) => {
        if (active) {
          setPatientsError(
            parseApiError(err, 'Failed to load eligible confirmed appointments.').message
          );
        }
      })
      .finally(() => {
        if (active) setLoadingPatients(false);
      });

    return () => {
      active = false;
    };
  }, [initialPatientId, refreshTick]);

  // Unique eligible patients keyed by PatientProfile ID (appointment.patient)
  const eligiblePatients = useMemo(() => {
    const map = new Map();
    for (const appt of confirmedAppointments) {
      if (!map.has(appt.patient)) {
        map.set(appt.patient, {
          patientProfileId: appt.patient,
          name: appt.patient_name || 'Patient',
          code: appt.patient_code || `ID ${appt.patient}`,
        });
      }
    }
    return Array.from(map.values());
  }, [confirmedAppointments]);

  const patientOptions = useMemo(
    () =>
      eligiblePatients.map((p) => ({
        value: String(p.patientProfileId),
        label: `${p.name} (${p.code})`,
      })),
    [eligiblePatients]
  );

  // Fetch patient medical history via GET /api/patients/doctor/{patientProfileId}/
  useEffect(() => {
    if (!selectedPatientId) return undefined;

    let active = true;

    getDoctorPatientDetail(selectedPatientId)
      .then((response) => {
        if (active) {
          setDetail(response?.data || null);
          setDetailError('');
          setAccessRestricted(false);
        }
      })
      .catch((err) => {
        if (!active) return;
        const parsed = parseApiError(err, 'Failed to load patient medical history.');
        setDetail(null);
        if (parsed.status === 404 || parsed.status === 403) {
          setAccessRestricted(true);
          setDetailError(
            'Access restricted: medical history is only available for patients who currently have a confirmed appointment assigned to you.'
          );
        } else {
          setDetailError(parsed.message);
        }
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [selectedPatientId, refreshTick]);

  const handleSelectPatient = (event) => {
    const nextId = event.target.value;
    setSelectedPatientId(nextId);
    if (!nextId) {
      setDetail(null);
      setDetailError('');
      setAccessRestricted(false);
      setLoadingDetail(false);
    } else {
      setLoadingDetail(true);
      setDetailError('');
      setAccessRestricted(false);
    }
    const nextParams = new URLSearchParams(searchParams);
    if (nextId) nextParams.set('patient', nextId);
    else nextParams.delete('patient');
    setSearchParams(nextParams, { replace: true });
  };

  const patient = detail?.patient || null;
  const consultationHistory = Array.isArray(detail?.consultation_history)
    ? detail.consultation_history
    : [];
  const prescriptionHistory = Array.isArray(detail?.prescription_history)
    ? detail.prescription_history
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patient Details & Medical History"
        subtitle="Read-only medical history for patients with an active confirmed appointment."
        actions={
          <>
            <Link to="/doctor/appointments">
              <Button variant="outline" size="sm" leftIcon={CalendarDays}>
                Appointments
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              leftIcon={RefreshCw}
              onClick={reload}
              loading={loadingPatients || loadingDetail}
            >
              Refresh
            </Button>
          </>
        }
      />

      {patientsError && (
        <ErrorAlert variant="error" message={patientsError} onRetry={reload} />
      )}

      {/* Patient Selector Card */}
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-md">
            <Select
              label="Select Patient (Confirmed Appointments)"
              name="patient_select"
              placeholder={
                loadingPatients
                  ? 'Loading eligible patients...'
                  : eligiblePatients.length === 0
                    ? 'No confirmed appointments available'
                    : 'Choose a patient'
              }
              options={patientOptions}
              value={selectedPatientId}
              onChange={handleSelectPatient}
              disabled={loadingPatients || eligiblePatients.length === 0}
            />
          </div>

          <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
            Showing only patients with confirmed visits assigned to you. Medical
            history is read-only.
          </p>
        </div>
      </Card>

      {/* Content states */}
      {loadingDetail ? (
        <Card className="flex items-center justify-center py-14">
          <LoadingSpinner label="Loading patient medical history..." />
        </Card>
      ) : accessRestricted ? (
        <Card className="py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
            <ShieldAlert className="h-6 w-6" strokeWidth={1.8} />
          </div>
          <h3 className="mt-4 font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
            Patient Record Access Restricted
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#71717A] dark:text-[#94A3B8]">
            {detailError}
          </p>
          <div className="mt-5">
            <Link to="/doctor/appointments">
              <Button variant="outline" size="sm">
                Return to Appointments
              </Button>
            </Link>
          </div>
        </Card>
      ) : detailError ? (
        <ErrorAlert variant="error" message={detailError} onRetry={reload} />
      ) : !selectedPatientId && !loadingPatients ? (
        <EmptyState
          icon={UserCheck}
          title="No eligible patients selected"
          description={
            eligiblePatients.length === 0
              ? 'You currently have no confirmed appointments. Once an appointment is confirmed, the patient’s history will be accessible here.'
              : 'Select a patient from the dropdown above to review their read-only medical history.'
          }
        />
      ) : (
        patient && (
          <div className="space-y-6">
            {/* Patient Summary Card */}
            <Card>
              <div className="flex flex-col gap-3 border-b border-[#E5E7EB] pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#30434D]">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#222222] dark:text-[#F1F5F9]">
                    {patient.full_name}
                  </h3>
                  <p className="font-mono text-xs font-medium text-[#28636C] dark:text-[#80C5CD]">
                    {patient.patient_id}
                  </p>
                </div>
                <span className="inline-flex w-fit items-center rounded-full border border-[#CCE5E7] bg-[#DBEFED]/60 px-3 py-1 text-xs font-medium text-[#28636C] dark:border-[#30434D] dark:bg-[#263640] dark:text-[#80C5CD]">
                  Read-only medical summary
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Date of Birth
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                    {formatDateIN(patient.date_of_birth)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">Age</p>
                  <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                    {patient.age ?? '—'} {patient.age !== undefined ? 'years' : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Gender
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                    {formatGender(patient.gender)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Blood Group
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#222222] dark:text-[#F1F5F9]">
                    {patient.blood_group === 'unknown'
                      ? 'Unknown'
                      : patient.blood_group || '—'}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-[#F7FAFA] p-4 dark:border-[#30434D] dark:bg-[#142129]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                  Recorded Medical History
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#222222] dark:text-[#F1F5F9]">
                  {patient.medical_history ||
                    'No prior medical history recorded for this patient.'}
                </p>
              </div>
            </Card>

            {/* Completed Consultation History */}
            <Card>
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DBEFED] text-[#4295A1] dark:bg-[#263640] dark:text-[#80C5CD]">
                  <ClipboardList className="h-[18px] w-[18px]" strokeWidth={1.8} />
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
                    Completed Consultation History
                  </h3>
                  <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Previous completed visits (private notes from other doctors
                    are excluded)
                  </p>
                </div>
              </div>

              {consultationHistory.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No completed consultations"
                  description="Completed consultation records for this patient will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {consultationHistory.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E5E7EB] bg-[#F7FAFA]/70 p-4 dark:border-[#30434D] dark:bg-[#142129]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2.5 dark:border-[#30434D]">
                        <p className="text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
                          Dr. {item.doctor_name}
                        </p>
                        <span className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                          Visit date: {formatDateIN(item.appointment_date)}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                            Symptoms
                          </p>
                          <p className="mt-0.5 text-sm text-[#222222] dark:text-[#F1F5F9]">
                            {item.symptoms || '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                            Diagnosis
                          </p>
                          <p className="mt-0.5 text-sm text-[#222222] dark:text-[#F1F5F9]">
                            {item.diagnosis || '—'}
                          </p>
                        </div>
                        {item.treatment_plan && (
                          <div className="sm:col-span-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                              Treatment Plan
                            </p>
                            <p className="mt-0.5 text-sm text-[#222222] dark:text-[#F1F5F9]">
                              {item.treatment_plan}
                            </p>
                          </div>
                        )}
                        {item.follow_up_date && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                              Follow-up Date
                            </p>
                            <p className="mt-0.5 text-sm font-medium text-[#28636C] dark:text-[#80C5CD]">
                              {formatDateIN(item.follow_up_date)}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Previous Prescription History */}
            <Card>
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DBEFED] text-[#4295A1] dark:bg-[#263640] dark:text-[#80C5CD]">
                  <Pill className="h-[18px] w-[18px]" strokeWidth={1.8} />
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
                    Prescription History
                  </h3>
                  <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                    Medications prescribed during completed visits
                  </p>
                </div>
              </div>

              {prescriptionHistory.length === 0 ? (
                <EmptyState
                  icon={Pill}
                  title="No prescriptions on record"
                  description="Prescriptions from completed consultations will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {prescriptionHistory.map((rx) => (
                    <div
                      key={rx.id}
                      className="rounded-xl border border-[#E5E7EB] bg-[#F7FAFA]/70 p-4 dark:border-[#30434D] dark:bg-[#142129]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2.5 dark:border-[#30434D]">
                        <p className="text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
                          Prescribed by Dr. {rx.doctor_name}
                        </p>
                        <span className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                          Issued: {formatDateIN(rx.created_at)}
                        </span>
                      </div>

                      {rx.instructions && (
                        <p className="mt-2.5 text-sm text-[#71717A] dark:text-[#94A3B8]">
                          <span className="font-medium text-[#222222] dark:text-[#F1F5F9]">
                            General Instructions:{' '}
                          </span>
                          {rx.instructions}
                        </p>
                      )}

                      {Array.isArray(rx.items) && rx.items.length > 0 && (
                        <div className="mt-3 overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white dark:border-[#30434D] dark:bg-[#1B2933]">
                          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                            <thead>
                              <tr className="border-b border-[#E5E7EB] bg-[#F7FAFA] dark:border-[#30434D] dark:bg-[#142129]">
                                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                                  Medicine
                                </th>
                                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                                  Dosage
                                </th>
                                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                                  Frequency
                                </th>
                                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                                  Duration
                                </th>
                                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
                                  Notes
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#30434D]">
                              {rx.items.map((med) => (
                                <tr key={med.id}>
                                  <td className="px-3.5 py-2 font-medium text-[#222222] dark:text-[#F1F5F9]">
                                    {med.medicine_name}
                                  </td>
                                  <td className="px-3.5 py-2 text-[#71717A] dark:text-[#94A3B8]">
                                    {med.dosage}
                                  </td>
                                  <td className="px-3.5 py-2 text-[#71717A] dark:text-[#94A3B8]">
                                    {med.frequency}
                                  </td>
                                  <td className="px-3.5 py-2 text-[#71717A] dark:text-[#94A3B8] whitespace-nowrap">
                                    {med.duration_days}{' '}
                                    {med.duration_days === 1 ? 'day' : 'days'}
                                  </td>
                                  <td className="px-3.5 py-2 text-[#71717A] dark:text-[#94A3B8]">
                                    {med.instructions || '—'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )
      )}
    </div>
  );
}
