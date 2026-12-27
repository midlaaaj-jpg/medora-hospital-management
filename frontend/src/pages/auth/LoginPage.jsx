import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, User } from 'lucide-react';
import AuthLayout from '../../components/auth/AuthLayout';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorAlert from '../../components/common/ErrorAlert';
import { useAuth } from '../../hooks/useAuth';
import { parseApiError } from '../../utils/errors';
import { getHomePathForRole } from '../../utils/roleConfig';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [username, setUsername] = useState(location.state?.username || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const registrationMessage = location.state?.registeredMessage || '';

  const validate = () => {
    const errors = {};
    if (!username.trim()) {
      errors.username = 'Please enter your username.';
    }
    if (!password) {
      errors.password = 'Please enter your password.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!validate()) return;

    setSubmitting(true);

    try {
      const authenticatedUser = await login({
        username: username.trim(),
        password,
        rememberMe,
      });

      const destination = getHomePathForRole(
        authenticatedUser?.role
      );

      navigate(destination, { replace: true });

    } catch (error) {
      const parsed = parseApiError(
        error,
        'Unable to sign in. Please try again.'
      );

      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);

    } finally {
      setSubmitting(false);
    }
  };


  return (
    <AuthLayout align="center" formMaxWidth="max-w-[420px]">
      <div className="mb-7">
        <h1 className="font-display text-[26px] sm:text-[28px] font-semibold tracking-tight text-[#222222] dark:text-[#F1F5F9]">
          Welcome Back to Medora
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#71717A] dark:text-[#94A3B8]">
          Sign in to continue managing patients, appointments, and hospital
          operations.
        </p>
      </div>

      <div className="space-y-4">
        {registrationMessage && !formError && (
          <ErrorAlert variant="success" message={registrationMessage} />
        )}

        {formError && <ErrorAlert variant="error" message={formError} />}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <Input
          label="Username"
          name="username"
          type="text"
          autoComplete="username"
          placeholder="Enter your username"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            if (fieldErrors.username) {
              setFieldErrors((prev) => ({ ...prev, username: '' }));
            }
          }}
          leftIcon={User}
          error={fieldErrors.username}
          required
        />

        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: '' }));
            }
          }}
          leftIcon={Lock}
          error={fieldErrors.password}
          required
        />

        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#71717A] dark:text-[#94A3B8] select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-[#E5E7EB] accent-[#4295A1] focus:ring-[#4295A1]/30 dark:border-[#30434D]"
            />
            <span>Remember me on this device</span>
          </label>
        </div>

        <Button
          type="submit"
          shape="pill"
          size="lg"
          fullWidth
          loading={submitting}
          className="mt-2"
        >
          {submitting ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-[#71717A] dark:text-[#94A3B8]">
        New to Medora?{' '}
        <Link
          to="/register"
          className="font-medium text-[#4295A1] hover:text-[#367E89] hover:underline dark:text-[#80C5CD] dark:hover:text-[#A4D8DE]"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
