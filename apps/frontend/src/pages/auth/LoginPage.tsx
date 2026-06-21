import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, LogIn, AlertCircle } from 'lucide-react';

const loginSchema = z.object({
  correo: z.string().email('Correo no válido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginForm) => {
    setError('');
    try {
      await login(data.correo, data.password);
      // Redirigir según rol
      const user = JSON.parse(localStorage.getItem('user') ?? '{}');
      const redirectMap: Record<string, string> = {
        Administrador: '/admin/dashboard',
        SoporteTecnico: '/soporte/dashboard',
        Empleado: '/empleado/dashboard',
        Candidato: '/candidato/dashboard',
      };
      navigate(redirectMap[user.rol] ?? '/');
    } catch {
      setError('Correo o contraseña incorrectos. Verifique sus credenciales.');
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
        padding: '1rem',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Background decoration */}
      <div
        style={{
          position: 'absolute',
          top: '-10%',
          right: '-5%',
          width: '400px',
          height: '400px',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.05)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-15%',
          left: '-8%',
          width: '500px',
          height: '500px',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid rgba(255,255,255,0.04)',
        }}
      />

      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          position: 'relative',
          zIndex: 1,
          animation: 'slideUp 0.4s ease',
        }}
      >
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              width: 64,
              height: 64,
              background: 'rgba(255,255,255,0.15)',
              borderRadius: 'var(--radius-xl)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
              fontSize: '2rem',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.2)',
            }}
          >
            🌾
          </div>
          <h1 style={{ color: 'white', fontSize: '1.5rem', marginBottom: '0.25rem' }}>
            Sistema de RRHH
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.875rem' }}>
            Molinos del Higuamo
          </p>
        </div>

        {/* Card de login */}
        <div
          style={{
            background: 'rgba(255,255,255,0.97)',
            borderRadius: 'var(--radius-xl)',
            padding: '2rem',
            boxShadow: '0 25px 50px rgba(0,0,0,0.3)',
            backdropFilter: 'blur(10px)',
          }}
        >
          <h2 style={{ marginBottom: '0.25rem', fontSize: '1.25rem' }}>
            Iniciar sesión
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
            Ingrese sus credenciales para acceder al sistema
          </p>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="form-group">
              <label className="form-label" htmlFor="correo">Correo electrónico</label>
              <input
                id="correo"
                type="email"
                className="form-control"
                placeholder="usuario@molinos.com"
                autoComplete="email"
                {...register('correo')}
              />
              {errors.correo && (
                <span className="form-error">
                  <AlertCircle size={12} /> {errors.correo.message}
                </span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">Contraseña</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  style={{ paddingRight: '2.75rem' }}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--color-text-muted)',
                    display: 'flex',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <span className="form-error">
                  <AlertCircle size={12} /> {errors.password.message}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={isSubmitting}
              style={{ marginTop: '0.5rem' }}
              id="btn-login"
            >
              {isSubmitting ? (
                <span className="spinner" style={{ width: 20, height: 20 }} />
              ) : (
                <>
                  <LogIn size={18} />
                  Iniciar sesión
                </>
              )}
            </button>
          </form>

          <div className="divider" />

          <p style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
            ¿Eres nuevo?{' '}
            <Link to="/registro" style={{ fontWeight: 600 }}>
              Regístrate como candidato
            </Link>
          </p>
        </div>

        {/* Link portal público */}
        <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
          <Link
            to="/vacantes"
            style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem' }}
          >
            Ver vacantes disponibles →
          </Link>
        </div>
      </div>
    </div>
  );
}
