
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
  Save,
  CircleCheck,
  CircleAlert,
  CalendarDays,
  Droplets,
  IdCard,
} from 'lucide-react';

import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';

import {
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
} from '../../api/patientsApi';

import { formatDateIN } from '../../utils/format';
import { parseApiError } from '../../utils/errors';

const panelClass =
  'rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 dark:border-[#30434D] dark:bg-[#1B2933]';

const inputClass =
  'w-full rounded-xl border border-[#E5E7EB] bg-[#F4F4F5] px-4 py-3 text-sm outline-none transition focus:border-[#4295A1] focus:ring-2 focus:ring-[#4295A1]/20 disabled:opacity-60 dark:border-[#30434D] dark:bg-[#263640]';

const emptyPassword = {
  old_password: '',
  new_password: '',
  confirm_password: '',
};

function profileToForm(profile) {
  return {
    first_name: profile.user?.first_name || '',
    last_name: profile.user?.last_name || '',
    email: profile.user?.email || '',
    contact: profile.contact || '',
    address: profile.address || '',
  };
}

function getErrorMessage(error) {
  const parsed = parseApiError(error);

  return (
    parsed.message ||
    'Something went wrong. Please try again.'
  );
}

function getFieldErrors(error) {
  const response = error.response?.data;

  if (!response) return {};

  const source =
    response.errors || response.data || response;

  const result = {};

  function extract(value) {
    if (Array.isArray(value)) {
      return value.join(' ');
    }

    if (typeof value === 'string') {
      return value;
    }

    return '';
  }

  [
    'first_name',
    'last_name',
    'email',
    'contact',
    'address',
    'old_password',
    'new_password',
    'confirm_password',
  ].forEach((field) => {
    const message = extract(
      source[field] || source.user?.[field]
    );

    if (message) {
      result[field] = message;
    }
  });

  return result;
}

function Feedback({ message, type = 'success' }) {
  if (!message) return null;

  const Icon =
    type === 'success'
      ? CircleCheck
      : CircleAlert;

  return (
    <div
      role={type === 'success' ? 'status' : 'alert'}
      className={`flex items-start gap-3 rounded-xl p-4 text-sm ${
        type === 'success'
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200'
          : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200'
      }`}
    >
      <Icon size={19} className="shrink-0" />

      <span>{message}</span>
    </div>
  );
}

function InfoField({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">

      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DBEFED] text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
        <Icon size={18} />
      </div>

      <div className="min-w-0">

        <p className="text-xs opacity-60">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold">
          {value || '—'}
        </p>

      </div>
    </div>
  );
}

function FormField({
  label,
  name,
  value,
  onChange,
  error,
  type = 'text',
  disabled = false,
  required = false,
  autoComplete,
  maxLength,
}) {
  return (
    <div className="space-y-2">

      <label
        htmlFor={name}
        className="block text-sm font-medium"
      >
        {label}

        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required={required}
        autoComplete={autoComplete}
        maxLength={maxLength}
        aria-invalid={!!error}
        aria-describedby={
          error ? `${name}-error` : undefined
        }
        className={`${inputClass} ${
          error ? 'border-red-500' : ''
        }`}
      />

      {error && (
        <p
          id={`${name}-error`}
          className="text-xs text-red-500"
        >
          {error}
        </p>
      )}
    </div>
  );
}

function PasswordField({
  label,
  name,
  value,
  onChange,
  error,
  disabled,
  autoComplete,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-2">

      <label
        htmlFor={name}
        className="block text-sm font-medium"
      >
        {label}

        <span className="ml-1 text-red-500">
          *
        </span>
      </label>

      <div className="relative">

        <input
          id={name}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          disabled={disabled}
          autoComplete={autoComplete}
          required
          aria-invalid={!!error}
          aria-describedby={
            error ? `${name}-error` : undefined
          }
          className={`${inputClass} pr-12 ${
            error ? 'border-red-500' : ''
          }`}
        />

        <button
          type="button"
          disabled={disabled}
          aria-label={
            visible
              ? `Hide ${label}`
              : `Show ${label}`
          }
          onClick={() => setVisible(!visible)}
          className="absolute right-4 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
        >
          {visible ? (
            <EyeOff size={19} />
          ) : (
            <Eye size={19} />
          )}
        </button>

      </div>

      {error && (
        <p
          id={`${name}-error`}
          className="text-xs text-red-500"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default function PatientProfilePage() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    contact: '',
    address: '',
  });

  const [password, setPassword] =
    useState(emptyPassword);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] =
    useState(false);

  const [loadError, setLoadError] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] =
    useState('');

  const [passwordError, setPasswordError] =
    useState('');

  const [profileFields, setProfileFields] =
    useState({});

  const [passwordFields, setPasswordFields] =
    useState({});

  // Fetch authenticated patient's own profile.

  async function loadProfile() {
    setLoading(true);
    setLoadError('');

    try {
      const response = await getMyProfile();

      setProfile(response.data);
      setForm(profileToForm(response.data));

    } catch (error) {
      setLoadError(getErrorMessage(error));

    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => loadProfile(), 0);
    return () => clearTimeout(timer);
  }, []);

  // Handle profile form changes.

  function handleProfileChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setProfileFields((previous) => ({
      ...previous,
      [name]: '',
    }));

    setProfileSuccess('');
    setProfileError('');
  }

  // Handle password form changes.

  function handlePasswordChange(event) {
    const { name, value } = event.target;

    setPassword((previous) => ({
      ...previous,
      [name]: value,
    }));

    setPasswordFields((previous) => ({
      ...previous,
      [name]: '',
    }));

    setPasswordError('');
  }

  // Restore last saved profile values.

  function resetProfile() {
    if (!profile) return;

    setForm(profileToForm(profile));
    setProfileFields({});
    setProfileError('');
    setProfileSuccess('');
  }

  // Update permitted profile fields only.

  async function handleProfileSubmit(event) {
    event.preventDefault();

    if (saving || changingPassword) return;

    setProfileError('');
    setProfileSuccess('');
    setProfileFields({});

    const errors = {};

    if (!/^[0-9]{10}$/.test(form.contact.trim())) {
      errors.contact =
        'Enter a valid 10-digit contact number.';
    }

    if (Object.keys(errors).length) {
      setProfileFields(errors);
      return;
    }

    const payload = {
      user: {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
      },
      contact: form.contact.trim(),
      address: form.address.trim(),
    };

    setSaving(true);

    try {
      const response = await updateMyProfile(payload);

      setProfile(response.data);
      setForm(profileToForm(response.data));

      setProfileSuccess(
        'Your profile has been updated successfully.'
      );

    } catch (error) {
      setProfileFields(getFieldErrors(error));
      setProfileError(getErrorMessage(error));

    } finally {
      setSaving(false);
    }
  }

  // Change password using the verified backend fields.

  async function handlePasswordSubmit(event) {
    event.preventDefault();

    if (changingPassword || saving) return;

    setPasswordError('');
    setPasswordFields({});

    const errors = {};

    if (!password.old_password) {
      errors.old_password =
        'Enter your current password.';
    }

    if (!password.new_password) {
      errors.new_password =
        'Enter your new password.';
    } else if (
      password.old_password === password.new_password
    ) {
      errors.new_password =
        'New password must be different.';
    }

    if (
      password.new_password !== password.confirm_password
    ) {
      errors.confirm_password =
        'Passwords do not match.';
    }

    if (Object.keys(errors).length) {
      setPasswordFields(errors);
      return;
    }

    setChangingPassword(true);

    try {
      await changeMyPassword({
        old_password: password.old_password,
        new_password: password.new_password,
        confirm_password: password.confirm_password,
      });

    } catch (error) {
      setPasswordFields(getFieldErrors(error));
      setPasswordError(getErrorMessage(error));
      setChangingPassword(false);
      return;
    }

    // Password change succeeded.
    // The backend revokes the authentication token.

    setPassword({ ...emptyPassword });

    window.alert(
      'Password changed successfully. Please sign in again using your new password.'
    );

    try {
      await logout();
    } catch {
      // The previous token may already be invalid.
    } finally {
      setChangingPassword(false);
      navigate('/login', { replace: true });
    }
  }

  if (loading) {
    return (
      <div className={panelClass}>
        <p
          role="status"
          className="py-12 text-center opacity-70"
        >
          Loading your profile...
        </p>
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className={`${panelClass} space-y-4`}>

        <Feedback
          type="error"
          message={
            loadError || 'Profile not available.'
          }
        />

        <Button onClick={loadProfile}>
          Try Again
        </Button>

      </div>
    );
  }

  const fullName =
    [
      profile.user?.first_name,
      profile.user?.last_name,
    ]
      .filter(Boolean)
      .join(' ') ||
    profile.user?.username ||
    'Patient';

  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0].toUpperCase())
    .join('');

  const gender = profile.gender
    ? profile.gender.charAt(0).toUpperCase() +
      profile.gender.slice(1)
    : '—';

  const originalForm = profileToForm(profile);

  const isDirty = Object.keys(form).some(
    (key) => form[key] !== originalForm[key]
  );

  const busy = saving || changingPassword;

  return (
    <div className="space-y-6">

      {/* Page heading */}

      <div>
        <h1 className="text-2xl font-bold">
          My Profile
        </h1>

        <p className="mt-1 text-sm opacity-70">
          Manage your personal information
          and account security.
        </p>
      </div>

      {/* Profile overview */}

      <section className={panelClass}>

        <div className="flex flex-wrap items-center gap-5">

          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#DBEFED] text-3xl font-bold text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
            {initials}
          </div>

          <div className="min-w-0 flex-1">

            <h2 className="break-words text-xl font-bold">
              {fullName}
            </h2>

            <p className="mt-1 text-sm opacity-70">
              {profile.patient_id}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">

              <span className="rounded-full bg-[#DBEFED] px-3 py-1 text-xs font-semibold text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
                Patient
              </span>

              {profile.is_active === true && (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200">
                  Active
                </span>
              )}

            </div>
          </div>

          <ShieldCheck
            size={30}
            className="text-[#4295A1]"
          />

        </div>

        <div className="mt-6 grid gap-6 border-t border-[#E5E7EB] pt-6 sm:grid-cols-2 xl:grid-cols-3 dark:border-[#30434D]">

          <InfoField
            icon={IdCard}
            label="Patient ID"
            value={profile.patient_id}
          />

          <InfoField
            icon={UserRound}
            label="Username"
            value={profile.user?.username}
          />

          <InfoField
            icon={CalendarDays}
            label="Date of Birth"
            value={
              profile.date_of_birth
                ? formatDateIN(profile.date_of_birth)
                : '—'
            }
          />

          <InfoField
            icon={UserRound}
            label="Age"
            value={
              profile.age != null
                ? `${profile.age} years`
                : '—'
            }
          />

          <InfoField
            icon={UserRound}
            label="Gender"
            value={gender}
          />

          <InfoField
            icon={Droplets}
            label="Blood Group"
            value={profile.blood_group}
          />

          <InfoField
            icon={Mail}
            label="Email Address"
            value={profile.user?.email}
          />

          <InfoField
            icon={Phone}
            label="Contact Number"
            value={profile.contact}
          />

          <InfoField
            icon={MapPin}
            label="Address"
            value={profile.address}
          />

        </div>
      </section>

      {/* Edit profile and password sections */}

      <div className="grid items-start gap-6 xl:grid-cols-2">

        {/* Personal information form */}

        <section className={panelClass}>

          <div className="mb-6 flex items-start gap-3">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DBEFED] text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
              <UserRound size={22} />
            </div>

            <div>
              <h2 className="font-bold">
                Personal Information
              </h2>

              <p className="mt-1 text-xs opacity-70">
                Update your name and contact details.
              </p>
            </div>

          </div>

          <form
            onSubmit={handleProfileSubmit}
            className="space-y-5"
          >

            <Feedback
              message={profileSuccess}
            />

            <Feedback
              type="error"
              message={profileError}
            />

            <div className="grid gap-4 sm:grid-cols-2">

              <FormField
                label="First Name"
                name="first_name"
                value={form.first_name}
                onChange={handleProfileChange}
                error={profileFields.first_name}
                disabled={busy}
                autoComplete="given-name"
                maxLength={150}
              />

              <FormField
                label="Last Name"
                name="last_name"
                value={form.last_name}
                onChange={handleProfileChange}
                error={profileFields.last_name}
                disabled={busy}
                autoComplete="family-name"
                maxLength={150}
              />

            </div>

            <FormField
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={handleProfileChange}
              error={profileFields.email}
              disabled={busy}
              autoComplete="email"
            />

            <FormField
              label="Contact Number"
              name="contact"
              type="tel"
              value={form.contact}
              onChange={handleProfileChange}
              error={profileFields.contact}
              disabled={busy}
              autoComplete="tel"
              maxLength={10}
              required
            />

            <div className="space-y-2">

              <label
                htmlFor="address"
                className="block text-sm font-medium"
              >
                Address
              </label>

              <textarea
                id="address"
                name="address"
                rows={4}
                value={form.address}
                onChange={handleProfileChange}
                disabled={busy}
                autoComplete="street-address"
                aria-invalid={!!profileFields.address}
                className={`${inputClass} resize-y ${
                  profileFields.address
                    ? 'border-red-500'
                    : ''
                }`}
              />

              {profileFields.address && (
                <p className="text-xs text-red-500">
                  {profileFields.address}
                </p>
              )}

            </div>

            <div className="rounded-xl bg-[#DBEFED] p-3 text-xs leading-relaxed text-[#245B63] dark:bg-[#263F46] dark:text-[#80C5CD]">
              Patient ID, username, date of birth,
              gender, blood group and clinical records
              cannot be changed here. Contact the
              hospital for corrections.
            </div>

            <div className="flex flex-wrap gap-3">

              <Button
                type="submit"
                disabled={busy || !isDirty}
              >
                <Save size={17} />

                {saving
                  ? 'Saving...'
                  : 'Save Changes'}
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={busy || !isDirty}
                onClick={resetProfile}
              >
                Reset
              </Button>

            </div>

          </form>
        </section>

        {/* Change password form */}

        <section className={panelClass}>

          <div className="mb-6 flex items-start gap-3">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DBEFED] text-[#317781] dark:bg-[#263F46] dark:text-[#80C5CD]">
              <LockKeyhole size={22} />
            </div>

            <div>
              <h2 className="font-bold">
                Change Password
              </h2>

              <p className="mt-1 text-xs opacity-70">
                Keep your patient account secure.
              </p>
            </div>

          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="space-y-5"
          >

            <Feedback
              type="error"
              message={passwordError}
            />

            <PasswordField
              label="Current Password"
              name="old_password"
              value={password.old_password}
              onChange={handlePasswordChange}
              error={passwordFields.old_password}
              disabled={busy}
              autoComplete="current-password"
            />

            <PasswordField
              label="New Password"
              name="new_password"
              value={password.new_password}
              onChange={handlePasswordChange}
              error={passwordFields.new_password}
              disabled={busy}
              autoComplete="new-password"
            />

            <PasswordField
              label="Confirm New Password"
              name="confirm_password"
              value={password.confirm_password}
              onChange={handlePasswordChange}
              error={passwordFields.confirm_password}
              disabled={busy}
              autoComplete="new-password"
            />

            <div className="rounded-xl bg-[#F4F4F5] p-4 dark:bg-[#263640]">

              <p className="mb-2 text-sm font-semibold">
                Password recommendations
              </p>

              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed opacity-70">
                <li>
                  Use at least 8 characters.
                </li>

                <li>
                  Avoid commonly used passwords.
                </li>

                <li>
                  Avoid passwords containing only numbers.
                </li>

                <li>
                  Avoid using your personal information.
                </li>

                <li>
                  Choose a different password from
                  your current one.
                </li>
              </ul>

            </div>

            <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 dark:bg-amber-950 dark:text-amber-200">

              <ShieldCheck
                size={18}
                className="shrink-0"
              />

              <p>
                After changing your password,
                you will be signed out and asked
                to sign in again.
              </p>

            </div>

            <Button
              type="submit"
              disabled={busy}
            >
              <LockKeyhole size={17} />

              {changingPassword
                ? 'Updating Password...'
                : 'Update Password'}
            </Button>

          </form>
        </section>

      </div>
    </div>
  );
}
