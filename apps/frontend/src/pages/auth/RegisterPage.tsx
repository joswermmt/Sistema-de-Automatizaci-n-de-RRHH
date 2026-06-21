import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { UserPlus, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';

const registerSchema = z.object({
  nombre: z.string().min(2, 'Mínimo 2 caracteres').max(60),
  apellido: z.string().min(2, 'Mínimo 2 caracteres').max(60),
  correo: z.string().email('Correo no válido'),
  password: z
    .string()
    .min(8, 'Mínimo 8 caracteres')
    .regex(/[A-Z]/, 'Debe incluir al menos una mayúscula')
    .regex(/[a-z]/, 'Debe incluir al menos una minúscula')
    .regex(/[0-9]/, 'Debe incluir al menos un número')
    .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/, 'Debe incluir un carácter especial'),
  confirmarPassword: z.string(),
}).refine((data) => data.password === data.confirmarPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmarPassword'],
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { register: authRegister } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const password = watch('password', '');
  const rules = [
    { label: '8 caracteres mínimo', ok: password.length >= 8 },
    { label: 'Una mayúscula', ok: /[A-Z]/.test(password) },
    { label: 'Una minúscula', ok: /[a-z]/.test(password) },
    { label: 'Un número', ok: /[0-9]/.test(password) },
    { label: 'Un carácter especial', ok: /[!@#$%^&*]/.test(password) },
  ];

  const onSubmit = async (data: RegisterForm) => {
    setError('');
    try {
      await authRegister({
        nombre: data.nombre,
        apellido: data.apellido,
        correo: data.correo,
        password: data.password,
      });
      navigate('/candidato/dashboard');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(typeof msg === 'string' ? msg : 'El correo ya está registrado o hubo un error. Intente de nuevo.');
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, var(--color-brand-950) 0%, var(--color-brand-800) 50%, var(--color-brand-600) 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <div style={{ width: '100%', maxWidth: '480px', animation: 'slideUp 0.4s ease' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🌾</div>
          <h1 style={{ color: 'white', fontSize: '1.35rem' }}>Crear cuenta de candidato</h1>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.85rem' }}>
            Molinos del Higuamo — Sistema de RRHH
          </p>
        </div>

        <div
          style={{
            background: 'rgba(255,255,255,0.97)',
            borderRadius: 'var(--radius-xl)',
            padding: '2rem',
            boxShadow: '0 25px 50px rgba(0,0,0,0.3)',
          }}
        >
          <h2 style={{ fontSize: '1.1rem', marginBottom: '1.25rem' }}>Datos personales</h2>

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="nombre">Nombre</label>
                <input
                  id="nombre"
                  className="form-control"
                  placeholder="Juan"
                  {...register('nombre')}
                />
                {errors.nombre && <span className="form-error">{errors.nombre.message}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="apellido">Apellido</label>
                <input
                  id="apellido"
                  className="form-control"
                  placeholder="Pérez"
                  {...register('apellido')}
                />
                {errors.apellido && <span className="form-error">{errors.apellido.message}</span>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="correo-reg">Correo electrónico</label>
              <input
                id="correo-reg"
                type="email"
                className="form-control"
                placeholder="juan.perez@email.com"
                {...register('correo')}
              />
              {errors.correo && <span className="form-error">{errors.correo.message}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password-reg">Contraseña</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="password-reg"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="Mínimo 8 caracteres"
                  style={{ paddingRight: '2.75rem' }}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute', right: '0.75rem', top: '50%',
                    transform: 'translateY(-50%)', background: 'none', border: 'none',
                    cursor: 'pointer', color: 'var(--color-text-muted)', display: 'flex',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Indicadores de contraseña */}
              {password.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem', marginTop: '0.5rem' }}>
                  {rules.map((r) => (
                    <span
                      key={r.label}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '0.25rem',
                        fontSize: '0.7rem', fontWeight: 600,
                        color: r.ok ? 'var(--color-success)' : 'var(--color-text-muted)',
                      }}
                    >
                      <CheckCircle size={10} /> {r.label}
                    </span>
                  ))}
                </div>
              )}
              {errors.password && <span className="form-error">{errors.password.message}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirm-password">Confirmar contraseña</label>
              <input
                id="confirm-password"
                type="password"
                className="form-control"
                placeholder="Repita su contraseña"
                {...register('confirmarPassword')}
              />
              {errors.confirmarPassword && (
                <span className="form-error">{errors.confirmarPassword.message}</span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={isSubmitting}
              id="btn-register"
            >
              {isSubmitting ? (
                <span className="spinner" style={{ width: 20, height: 20 }} />
              ) : (
                <><UserPlus size={18} /> Crear cuenta</>
              )}
            </button>
          </form>

          <div className="divider" />
          <p style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" style={{ fontWeight: 600 }}>Iniciar sesión</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
