import jwt from 'jsonwebtoken';
import { unauthorized, forbidden } from '../utils/httpError.js';

// Чете токена от хедъра Authorization: Bearer <token>.
// При валиден токен слага req.user = { id, role }, иначе връща 401.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw unauthorized('Нужен е вход');
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, role: payload.role };
  } catch {
    throw unauthorized('Невалиден или изтекъл токен');
  }
  next();
}

// Пуска само потребители с една от изброените роли, иначе 403.
// Пример: router.post('/', requireAuth, requireRole('TEACHER', 'ADMIN'), create)
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw forbidden('Нямате права за това действие');
    }
    next();
  };
}
