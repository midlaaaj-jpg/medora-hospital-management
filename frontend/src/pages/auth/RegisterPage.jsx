import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Lock, Mail, Phone, User } from 'lucide-react';
import AuthLayout from '../../components/auth/AuthLayout';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Textarea from '../../components/common/Textarea';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';
import { useAuth } from '../../hooks/useAuth';
import { parseApiError } from '../../utils/errors';

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

const BLOOD_GROUP_OPTIONS = [
  { value: 'unknown', label: 'Unknown' },
  { value: 'A+', label: 'A+' },
  { value: 'A-', label: 'A-' },
  { value: 'B+', label: 'B+' },
  { value: 'B-', label: 'B-' },
  { value: 'AB+', label: 'AB+' },
  { value: 'AB-', label: 'AB-' },
  { value: 'O+', label: 'O+' },
  { value: 'O-', label: 'O-' },
];

const INITIAL_FORM = {
  username: '',
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  confirm_password: '',
  date_of_birth: '',
  gender: '',
  contact: '',
  blood_group: 'unknown',
  address: '',
};

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { registerPatient } = useAuth();

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const getError = (name) => fieldErrors[name] || fieldErrors[`user.${name}`] || '';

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

    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors['user.email'] = 'Please enter a valid email address.';
    }

    if (!form.password) {
      errors['user.password'] = 'Password is required.';
    } else if (form.password.length < 8) {
      errors['user.password'] = 'Password must be at least 8 characters.';
    }

    if (form.password !== form.confirm_password) {
      errors.confirm_password = 'Passwords do not match.';
    }

    if (!form.date_of_birth) {
      errors.date_of_birth = 'Date of birth is required.';
    } else if (form.date_of_birth > todayIso) {
      errors.date_of_birth = 'Date of birth cannot be in the future.';
    }

    if (!form.gender) {
      errors.gender = 'Please select your gender.';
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
      await registerPatient(payload);
      navigate('/login', {
        replace: true,
        state: {
          username: form.username.trim(),
          registeredMessage:
            'Your patient account has been created successfully. Please sign in to continue.',
        },
      });
    } catch (error) {
      const parsed = parseApiError(
        error,
        'Unable to create your account. Please check your details and try again.'
      );
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout align="top" formMaxWidth="max-w-[520px]">
      <div className="mb-6">
        <span className="inline-flex items-center rounded-full border border-[#CCE5E7] bg-[#DBEFED]/70 px-3 py-1 text-xs font-medium text-[#28636C] dark:border-[#30434D] dark:bg-[#1B2933] dark:text-[#80C5CD]">
          Patient Registration
        </span>
        <h1 className="mt-3 font-display text-[26px] sm:text-[28px] font-semibold tracking-tight text-[#222222] dark:text-[#F1F5F9]">
          Create Your Medora Account
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#71717A] dark:text-[#94A3B8]">
          Public registration creates a patient account to book appointments and
          view your records.
        </p>
      </div>

      {formError && (
        <ErrorAlert variant="error" message={formError} className="mb-5" />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Account Details Section */}
        <div className="space-y-3.5">
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
            Account Details
          </h2>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Input
              label="First Name"
              name="first_name"
              placeholder="e.g. Amina"
              value={form.first_name}
              onChange={handleChange}
              error={getError('first_name')}
              required
            />
            <Input
              label="Last Name"
              name="last_name"
              placeholder="e.g. Hassan"
              value={form.last_name}
              onChange={handleChange}
              error={getError('last_name')}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Input
              label="Username"
              name="username"
              autoComplete="username"
              placeholder="Choose a username"
              value={form.username}
              onChange={handleChange}
              leftIcon={User}
              error={getError('username')}
              required
            />
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              leftIcon={Mail}
              error={getError('email')}
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={form.password}
              onChange={handleChange}
              leftIcon={Lock}
              error={getError('password')}
              required
            />
            <Input
              label="Confirm Password"
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={form.confirm_password}
              onChange={handleChange}
              leftIcon={Lock}
              error={fieldErrors.confirm_password}
              required
            />
          </div>
        </div>

        {/* Patient Profile Section */}
        <div className="space-y-3.5 border-t border-[#E5E7EB] pt-5 dark:border-[#30434D]">
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8]">
            Patient Information
          </h2>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Input
              label="Date of Birth"
              name="date_of_birth"
              type="date"
              max={todayIso}
              value={form.date_of_birth}
              onChange={handleChange}
              leftIcon={Calendar}
              error={getError('date_of_birth')}
              required
            />
            <Select
              label="Gender"
              name="gender"
              placeholder="Select gender"
              options={GENDER_OPTIONS}
              value={form.gender}
              onChange={handleChange}
              error={getError('gender')}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
              error={getError('contact')}
              required
            />
            <Select
              label="Blood Group"
              name="blood_group"
              options={BLOOD_GROUP_OPTIONS}
              value={form.blood_group}
              onChange={handleChange}
              error={getError('blood_group')}
            />
          </div>

          <Textarea
            label="Address"
            name="address"
            rows={2}
            placeholder="Street address, city, postal code"
            value={form.address}
            onChange={handleChange}
            error={getError('address')}
            required
          />
        </div>

        <Button
          type="submit"
          shape="pill"
          size="lg"
          fullWidth
          loading={submitting}
        >
          {submitting ? 'Creating account...' : 'Create Patient Account'}
        </Button>
      </form>

      <p className="mt-6 pb-2 text-center text-sm text-[#71717A] dark:text-[#94A3B8]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-[#4295A1] hover:text-[#367E89] hover:underline dark:text-[#80C5CD] dark:hover:text-[#A4D8DE]"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
