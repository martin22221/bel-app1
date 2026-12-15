
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { api } from '../api/client.js';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorMessage from '../components/ui/ErrorMessage.jsx';
import Input from '../components/ui/Input.jsx';
import { useAuth } from '../hooks/useAuth.js';

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { token, user } = await api.login({ email, password });
      login(token, user);
      // ProtectedRoute подава целия адрес, заедно с параметрите и котвата
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto max-w-md">
      <h1 className="text-[28px] leading-[1.3] font-[750] tracking-[-1px]">Вход</h1>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Input
          label="Имейл"
          type="email"
          name="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Парола"
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <ErrorMessage>{error}</ErrorMessage>
        <Button type="submit" loading={loading} className="w-full">
          Влез
        </Button>
      </form>

      <p className="mt-5 text-center text-sub">
        Нямаш профил?{' '}
        <Link to="/register" className="font-semibold text-primary hover:underline">
          Регистрирай се
        </Link>
      </p>
    </Card>
  );
=======
function Login() {
  return <h1 className="text-[28px] leading-[1.3] font-[750] tracking-[-1px]">Вход</h1>;

}

export default Login;
