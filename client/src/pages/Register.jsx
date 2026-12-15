
function Register() {
  return <h1 className="text-[28px] leading-[1.3] font-[750] tracking-[-1px]">Регистрация</h1>;
=======
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api/client.js';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ErrorMessage from '../components/ui/ErrorMessage.jsx';
import Input from '../components/ui/Input.jsx';
import { useAuth } from '../hooks/useAuth.js';

function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  // Ключове: password, repeatPassword и server
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const newErrors = {};
    if (password.length < 8) newErrors.password = 'Паролата трябва да е поне 8 символа';
    if (password !== repeatPassword) newErrors.repeatPassword = 'Паролите не съвпадат';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      const { token, user } = await api.register({ name, email, password });
      login(token, user);
      navigate('/', { replace: true });
    } catch (err) {
      setErrors({ server: err.message });
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto max-w-md">
      <h1 className="text-[28px] leading-[1.3] font-[750] tracking-[-1px]">Регистрация</h1>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Input
          label="Име"
          type="text"
          name="name"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Input
          label="Имейл"
          type="email"
          name="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          label="Парола"
          type="password"
          name="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <Input
          label="Повтори паролата"
          type="password"
          name="repeatPassword"
          autoComplete="new-password"
          required
          value={repeatPassword}
          onChange={(event) => setRepeatPassword(event.target.value)}
          error={errors.repeatPassword}
        />

        <ErrorMessage>{errors.server}</ErrorMessage>
        <Button type="submit" loading={loading} className="w-full">
          Създай профил
        </Button>
      </form>

      <p className="mt-5 text-center text-sub">
        Вече имаш профил?{' '}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Влез
        </Link>
      </p>
    </Card>
  );

}

export default Register;
