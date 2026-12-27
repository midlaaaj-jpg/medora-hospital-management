
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Stethoscope,
  GraduationCap,
  BriefcaseMedical,
  CalendarDays,
  IndianRupee,
  UserRound,
} from 'lucide-react';

import Button from '../../components/common/Button';
import { listDoctors } from '../../api/doctorsApi';
import { listDepartments } from '../../api/departmentsApi';
import { formatCurrencyINR } from '../../utils/format';

const inputClass =
  'w-full rounded-xl border border-[#E5E7EB] bg-[#F4F4F5] px-4 py-3 text-sm outline-none focus:border-[#4295A1] dark:border-[#30434D] dark:bg-[#263640]';

export default function PatientDoctorsPage() {
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    async function fetchData() {
      setLoading(true);
      setError('');

      try {
        const [doctorResponse, departmentResponse] =
          await Promise.all([
            listDoctors({ is_available: true }),
            listDepartments(),
          ]);

        if (!active) return;

        setDoctors(
          doctorResponse.data.filter(
            (doctor) => doctor.is_available === true
          )
        );

        setDepartments(
          departmentResponse.data.filter(
            (item) => item.is_active === true
          )
        );
      } catch (err) {
        if (!active) return;

        setError(
          err.response?.data?.message ||
            err.response?.data?.detail ||
            'Unable to load doctors. Please try again.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchData();

    return () => {
      active = false;
    };
  }, [retry]);

  const filteredDoctors = doctors.filter((doctor) => {
    const matchesDepartment =
      !department ||
      String(doctor.department) === department;

    const matchesSearch = [
      doctor.full_name,
      doctor.specialization,
      doctor.department_name,
      doctor.qualification,
    ].some((value) =>
      String(value || '')
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    );

    return matchesDepartment && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Page heading */}

      <div>
        <h1 className="text-2xl font-bold">
          Find a Doctor
        </h1>

        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
          Explore available doctors and book your next appointment.
        </p>
      </div>

      {/* Search and department filter */}

      <div className="grid gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 dark:border-[#30434D] dark:bg-[#1B2933] sm:grid-cols-2">

        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            aria-label="Search doctors"
            className={`${inputClass} pl-10`}
            placeholder="Search doctor or specialization"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <select
          aria-label="Filter by department"
          className={inputClass}
          value={department}
          onChange={(event) =>
            setDepartment(event.target.value)
          }
        >
          <option value="">All Departments</option>

          {departments.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      {/* Loading state */}

      {loading && (
        <div
          role="status"
          className="rounded-2xl border border-gray-200 p-10 text-center dark:border-[#30434D]"
        >
          Loading available doctors...
        </div>
      )}

      {/* Error state */}

      {!loading && error && (
        <div
          role="alert"
          className="space-y-3 rounded-xl bg-red-50 p-4 text-red-700 dark:bg-red-950 dark:text-red-200"
        >
          <p>{error}</p>

          <Button
            variant="outline"
            onClick={() => setRetry((value) => value + 1)}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* Doctor results */}

      {!loading && !error && (
        <>
          <p className="text-sm text-gray-500 dark:text-slate-400">
            {filteredDoctors.length}{' '}
            {filteredDoctors.length === 1
              ? 'doctor'
              : 'doctors'}{' '}
            found
          </p>

          {/* Empty state */}

          {!filteredDoctors.length && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-12 text-center dark:border-[#30434D] dark:bg-[#1B2933]">

              <Stethoscope
                size={40}
                className="mx-auto mb-4 text-[#4295A1]"
              />

              <h2 className="font-semibold">
                No doctors found
              </h2>

              <p className="mt-2 text-sm opacity-70">
                Try another search or department.
              </p>

              <div className="mt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setDepartment('');
                  }}
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          )}

          {/* Doctor cards */}

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredDoctors.map((doctor) => (
              <article
                key={doctor.id}
                className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-shadow hover:shadow-md dark:border-[#30434D] dark:bg-[#1B2933]"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#DBEFED] text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
                    <UserRound size={28} />
                  </div>

                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-bold">
                      Dr. {doctor.full_name}
                    </h2>

                    <p className="text-sm font-medium text-[#317781] dark:text-[#80C5CD]">
                      {doctor.specialization}
                    </p>

                    <span className="mt-2 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      Available for booking
                    </span>
                  </div>
                </div>

                <div className="my-5 space-y-3 text-sm text-gray-600 dark:text-slate-300">

                  <div className="flex items-center gap-3">
                    <Stethoscope
                      size={17}
                      className="shrink-0 text-[#4295A1]"
                    />
                    <span>{doctor.department_name}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <GraduationCap
                      size={17}
                      className="shrink-0 text-[#4295A1]"
                    />
                    <span>{doctor.qualification}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <BriefcaseMedical
                      size={17}
                      className="shrink-0 text-[#4295A1]"
                    />
                    <span>
                      {doctor.experience} years of experience
                    </span>
                  </div>
                </div>

                <div className="mt-auto border-t border-[#E5E7EB] pt-4 dark:border-[#30434D]">

                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-sm opacity-70">
                      <IndianRupee size={15} />
                      Consultation Fee
                    </span>

                    <span className="text-xl font-bold">
                      {formatCurrencyINR(
                        doctor.consultation_fee
                      )}
                    </span>
                  </div>

                  <Button
                    className="w-full"
                    onClick={() =>
                      navigate(
                        `/patient/book-appointment?doctor=${doctor.id}`
                      )
                    }
                  >
                    <CalendarDays size={17} />
                    Book Appointment
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
