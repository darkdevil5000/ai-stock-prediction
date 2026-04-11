import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { sendOTP, generateOTP } from '../services/emailService';

interface LoginProps {
  onSwitchToSignup: () => void;
}

const Login = ({ onSwitchToSignup }: LoginProps) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generatedOTP, setGeneratedOTP] = useState('');

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setError('');

    const otpCode = generateOTP();
    setGeneratedOTP(otpCode);

    const response = await sendOTP(email, otpCode);
    setLoading(false);

    if (response.success) {
      setStep('otp');
    } else {
      setError(response.message);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) return;

    if (otp === generatedOTP) {
      const user = {
        email,
        name: email.split('@')[0],
      };
      login(user);
    } else {
      setError('Invalid OTP. Please try again.');
    }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    setError('');

    const otpCode = generateOTP();
    setGeneratedOTP(otpCode);

    const response = await sendOTP(email, otpCode);
    setLoading(false);

    if (!response.success) {
      setError(response.message);
    }
  };

  return (
    <div className="auth-page">
      {/* Animated Background */}
      <div className="auth-bg-animation">
        <div className="bg-blob bg-blob-1"></div>
        <div className="bg-blob bg-blob-2"></div>
        <div className="bg-blob bg-blob-3"></div>
        <div className="bg-grid"></div>
      </div>

      {/* Left Panel - Info */}
      <div className="auth-info-panel">
        <div className="auth-logo">
          <span className="logo-icon">📈</span>
          <span className="logo-text">ASMPT AI</span>
        </div>

        <div className="auth-features">
          <h2>AI-Powered Stock Predictions</h2>
          <ul className="features-list">
            <li>
              <span className="feature-icon">🤖</span>
              <span>Advanced ML Models</span>
            </li>
            <li>
              <span className="feature-icon">📊</span>
              <span>Real-Time Analytics</span>
            </li>
            <li>
              <span className="feature-icon">📈</span>
              <span>Accurate Predictions</span>
            </li>
            <li>
              <span className="feature-icon">🔒</span>
              <span>Secure & Private</span>
            </li>
          </ul>
        </div>

        <div className="auth-stats">
          <div className="stat">
            <div className="stat-number">10M+</div>
            <div className="stat-label">Data Points</div>
          </div>
          <div className="stat">
            <div className="stat-number">95%</div>
            <div className="stat-label">Accuracy</div>
          </div>
          <div className="stat">
            <div className="stat-number">50K+</div>
            <div className="stat-label">Users</div>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="auth-form-panel">
        <div className="auth-card-container">
          <div className="auth-card">
            <div className="auth-header">
              <h2>Welcome Back</h2>
              <p>Sign in to your dashboard</p>
            </div>

            <form onSubmit={step === 'email' ? handleSendOTP : handleVerifyOTP} className="auth-form">
              {step === 'email' ? (
                <>
                  <div className="form-group">
                    <label htmlFor="email">Email Address</label>
                    <div className="input-wrapper">
                      <span className="input-icon">✉️</span>
                      <input
                        type="email"
                        id="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        required
                        className="form-input"
                      />
                    </div>
                  </div>

                  <button type="submit" className="auth-button primary" disabled={loading}>
                    <span className="button-icon">→</span>
                    {loading ? 'Sending OTP...' : 'Send OTP'}
                  </button>
                </>
              ) : (
                <>
                  <div className="otp-info">
                    <p>We've sent a 6-digit code to</p>
                    <p className="email-display">{email}</p>
                  </div>

                  <div className="form-group">
                    <label htmlFor="otp">Enter OTP</label>
                    <div className="otp-input-wrapper">
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <input
                          key={i}
                          ref={(el) => (window as any)[`otp-input-login-${i}`] = el}
                          type="text"
                          maxLength={1}
                          value={otp[i] || ''}
                          onChange={(e) => {
                            const newOtp = otp.split('');
                            newOtp[i] = e.target.value.replace(/[^0-9]/g, '');
                            const newOtpStr = newOtp.join('');
                            setOtp(newOtpStr);
                            // Auto-advance to next field
                            if (newOtp[i] && i < 5) {
                              const nextInput = (window as any)[`otp-input-login-${i + 1}`];
                              if (nextInput) nextInput.focus();
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Backspace' && !otp[i] && i > 0) {
                              const prevInput = (window as any)[`otp-input-login-${i - 1}`];
                              if (prevInput) prevInput.focus();
                            }
                          }}
                          className="otp-input"
                          inputMode="numeric"
                        />
                      ))}
                    </div>
                  </div>

                  <button type="submit" className="auth-button primary" disabled={otp.length !== 6}>
                    <span className="button-icon">→</span>
                    Verify & Sign In
                  </button>

                  <button
                    type="button"
                    className="auth-button secondary"
                    onClick={handleResendOTP}
                    disabled={loading}
                  >
                    {loading ? 'Sending...' : 'Resend OTP'}
                  </button>
                </>
              )}

              {error && (
                <div className="error-message">
                  <span className="error-icon">⚠️</span>
                  {error}
                </div>
              )}
            </form>

            <div className="auth-divider">
              <span>New here?</span>
            </div>

            <button
              type="button"
              className="auth-button signup-link"
              onClick={onSwitchToSignup}
            >
              Create Account
            </button>

            <div className="auth-footer-links">
              <a href="#terms" className="footer-link">Terms</a>
              <a href="#privacy" className="footer-link">Privacy</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
