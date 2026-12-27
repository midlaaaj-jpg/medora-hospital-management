import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Textarea from '../../components/common/Textarea';
import ErrorAlert from '../../components/common/ErrorAlert';
import { registerPatientByStaff } from '../../api/patientsApi';
import { parseApiError } from '../../utils/errors';
import {
  BLOOD_GROUP_OPTIONS,
  GENDER_OPTIONS,
  getTodayIso,
} from '../../utils/format';

const INITIAL_FORM = {
  username: '',
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  date_of_birth: '',
  gender: '',
  contact: '',
  blood_group: 'unknown',
  address: '',
};

export default function ReceptionistPatientRegistrationPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [registeredPatient, setRegisteredPatient] = useState(null);

  const todayIso = getTodayIso();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name] || fieldErrors[`user.${name}`]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        delete next[`user.${name}`];
        return next;
      });
    }
  };

  const getFieldError = (name) =>
    fieldErrors[name] || fieldErrors[`user.${name}`] || '';

  const validate = () => {
    const errors = {};
    if (!form.first_name.trim()) {
      errors['user.first_name'] = 'First name is required.';
    }
    if (!form.last_name.trim()) {
      errors['user.last_name'] = 'Last name is required.';
    }
    if (!form.username.trim()) {
      errors['user.username'] = 'Username is required.';
    } else if (form.username.trim().length < 3) {
      errors['user.username'] = 'Username must be at least 3 characters.';
    }
    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      errors['user.email'] = 'Please enter a valid email address.';
    }
    if (!form.password) {
      errors['user.password'] = 'Password is required.';
    } else if (form.password.length < 8) {
      errors['user.password'] = 'Password must be at least 8 characters.';
    }
    if (!form.date_of_birth) {
      errors.date_of_birth = 'Date of birth is required.';
    } else if (form.date_of_birth > todayIso) {
      errors.date_of_birth = 'Date of birth cannot be in the future.';
    }
    if (!form.gender) {
      errors.gender = 'Please select a gender.';
    }
    const cleanContact = form.contact.trim();
    if (!cleanContact) {
      errors.contact = 'Contact number is required.';
    } else if (!/^[0-9]{10}$/.test(cleanContact)) {
      errors.contact = 'Contact number must contain exactly 10 digits.';
    }
    if (!form.address.trim()) {
      errors.address = 'Address is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    const payload = {
      user: {
        username: form.username.trim(),
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        password: form.password,
      },
      date_of_birth: form.date_of_birth,
      gender: form.gender,
      contact: form.contact.trim(),
      blood_group: form.blood_group || 'unknown',
      address: form.address.trim(),
    };

    setSubmitting(true);
    try {
      const response = await registerPatientByStaff(payload);
      const created = response?.data || null;
      // Immediately clear the password and form state
      setForm(INITIAL_FORM);
      setFieldErrors({});
      setRegisteredPatient({
        id: created?.id,
        patient_id: created?.patient_id,
        full_name:
          created?.full_name ||
          [payload.user.first_name, payload.user.last_name].filter(Boolean).join(' '),
      });
    } catch (err) {
      const parsed = parseApiError(
        err,
        'Failed to register patient. Please review the form and try again.'
      );
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patient Registration"
        subtitle="Register a new walk-in patient. The system assigns the patient role and generates a unique Patient ID automatically."
        actions={
          <Link to="/receptionist/patients">
            <Button variant="outline" size="sm" leftIcon={Users}>
              View Patient List
            </Button>
          </Link>
        }
      />

      {registeredPatient ? (
        <Card padding="lg" className="mx-auto max-w-xl text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DBEFED] text-[#4295A1] dark:bg-[#263640] dark:text-[#80C5CD]">
            <CheckCircle2 className="h-7 w-7" strokeWidth={1.8} />
          </div>
          <h3 className="mt-4 font-display text-xl font-semibold text-[#222222] dark:text-[#F1F5F9]">
            Patient Registered Successfully
          </h3>
          <p className="mt-2 text-sm text-[#71717A] dark:text-[#94A3B8]">
            {registeredPatient.full_name} has been added to the hospital system.
          </p>

          <div className="mx-auto mt-5 max-w-xs rounded-2xl border border-[#CCE5E7] bg-[#DBEFED]/55 px-5 py-4 dark:border-[#30434D] dark:bg-[#142129]">
            <p className="text-xs font-medium uppercase tracking-wider text-[#28636C] dark:text-[#80C5CD]">
              Generated Patient ID
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#222222] dark:text-[#F1F5F9]">
              {registeredPatient.patient_id || '—'}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {registeredPatient.id && (
              <Link
                to={`/receptionist/appointments?tab=book&patient=${registeredPatient.id}`}
              >
                <Button leftIcon={CalendarPlus}>Book Appointment</Button>
              </Link>
            )}
            <Link to="/receptionist/patients">
              <Button variant="outline" leftIcon={Users}>
                View Patient List
              </Button>
            </Link>
            <Button
              variant="secondary"
              leftIcon={UserPlus}
              onClick={() => setRegisteredPatient(null)}
            >
              Register Another Patient
            </Button>
          </div>
        </Card>
      ) : (
        <Card padding="lg" className="mx-auto max-w-3xl">
          {formError && (
            <ErrorAlert variant="error" message={formError} className="mb-5" />
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {/* Account Information */}
            <section className="space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
                  Account Information
                </h3>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Credentials created for the patient account. Role is assigned
                  automatically as Patient.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="First Name"
                  name="first_name"
                  placeholder="e.g. Rohan"
                  value={form.first_name}
                  onChange={handleChange}
                  error={getFieldError('first_name')}
                  required
                />
                <Input
                  label="Last Name"
                  name="last_name"
                  placeholder="e.g. Nair"
                  value={form.last_name}
                  onChange={handleChange}
                  error={getFieldError('last_name')}
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Username"
                  name="username"
                  autoComplete="off"
                  placeholder="Unique username"
                  value={form.username}
                  onChange={handleChange}
                  leftIcon={User}
                  error={getFieldError('username')}
                  required
                />
                <Input
                  label="Email"
                  name="email"
                  type="email"
                  placeholder="patient@example.com"
                  value={form.email}
                  onChange={handleChange}
                  leftIcon={Mail}
                  error={getFieldError('email')}
                />
              </div>

              <div className="sm:max-w-sm">
                <Input
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={form.password}
                  onChange={handleChange}
                  leftIcon={Lock}
                  helperText="Subject to Django password validation rules."
                  error={getFieldError('password')}
                  required
                />
              </div>
            </section>

            {/* Patient Information */}
            <section className="space-y-4 border-t border-[#E5E7EB] pt-6 dark:border-[#30434D]">
              <div>
                <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
                  Patient Information
                </h3>
                <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
                  Demographic and contact details for the patient record.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="Date of Birth"
                  name="date_of_birth"
                  type="date"
                  max={todayIso}
                  value={form.date_of_birth}
                  onChange={handleChange}
                  leftIcon={Calendar}
                  error={getFieldError('date_of_birth')}
                  required
                />
                <Select
                  label="Gender"
                  name="gender"
                  placeholder="Select gender"
                  options={GENDER_OPTIONS}
                  value={form.gender}
                  onChange={handleChange}
                  error={getFieldError('gender')}
                  required
                />
                <Select
                  label="Blood Group"
                  name="blood_group"
                  options={BLOOD_GROUP_OPTIONS}
                  value={form.blood_group}
                  onChange={handleChange}
                  error={getFieldError('blood_group')}
                />
              </div>

              <div className="sm:max-w-sm">
                <Input
                  label="Contact Number"
                  name="contact"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={form.contact}
                  onChange={handleChange}
                  leftIcon={Phone}
                  helperText="Digits only, 10 characters."
                  error={getFieldError('contact')}
                  required
                />
              </div>

              <Textarea
                label="Address"
                name="address"
                rows={3}
                placeholder="Street address, city, state, postal code"
                value={form.address}
                onChange={handleChange}
                error={getFieldError('address')}
                required
              />
            </section>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E5E7EB] pt-5 dark:border-[#30434D]">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setForm(INITIAL_FORM);
                  setFieldErrors({});
                  setFormError('');
                }}
                disabled={submitting}
              >
                Reset Form
              </Button>
              <Button
                type="submit"
                leftIcon={UserPlus}
                loading={submitting}
              >
                {submitting ? 'Registering...' : 'Register Patient'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
