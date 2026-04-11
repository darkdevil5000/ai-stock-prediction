import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { sendOTP, generateOTP } from '../services/emailService';

interface SignupProps {
  onSwitchToLogin: () => void;
}

const Signup = ({ onSwitchToLogin }: SignupProps) => {
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    otp: '',
  });
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generatedOTP, setGeneratedOTP] = useState('');
  const [agreed, setAgreed] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !agreed) return;

    setLoading(true);
    setError('');

    const otpCode = generateOTP();
    setGeneratedOTP(otpCode);

    const response = await sendOTP(formData.email, otpCode);
    setLoading(false);

    if (response.success) {
      setStep('otp');
    } else {
      setError(response.message);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.otp) return;

    if (formData.otp === generatedOTP) {
      const user = {
        email: formData.email,
        name: formData.name,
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

    const response = await sendOTP(formData.email, otpCode);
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
          <h2>Join the AI Revolution</h2>
          <ul className="features-list">
            <li>
              <span className="feature-icon">🚀</span>
              <span>Get Started in Seconds</span>
            </li>
            <li>
              <span className="feature-icon">📊</span>
              <span>Real-Time Stock Data</span>
            </li>
            <li>
              <span className="feature-icon">🎯</span>
              <span>Smart Predictions</span>
            </li>
            <li>
              <span className="feature-icon">💡</span>
              <span>Expert Insights</span>
            </li>
          </ul>
        </div>

        <div className="auth-stats">
          <div className="stat">
            <div className="stat-number">98%</div>
            <div className="stat-label">Success Rate</div>
          </div>
          <div className="stat">
            <div className="stat-number">24/7</div>
            <div className="stat-label">Support</div>
          </div>
          <div className="stat">
            <div className="stat-number">0</div>
            <div className="stat-label">Fees</div>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="auth-form-panel">
        <div className="auth-card-container">
          <div className="auth-card">
            <div className="auth-header">
              <h2>Create Account</h2>
              <p>Join thousands of traders</p>
            </div>

            <form onSubmit={step === 'form' ? handleSendOTP : handleVerifyOTP} className="auth-form">
              {step === 'form' ? (
                <>
                  <div className="form-group">
                    <label htmlFor="name">Full Name</label>
                    <div className="input-wrapper">
                      <span className="input-icon">👤</span>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        placeholder="Enter your full name"
                        required
                        className="form-input"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="email">Email Address</label>
                    <div className="input-wrapper">
                      <span className="input-icon">✉️</span>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="Enter your email"
                        required
                        className="form-input"
                      />
                    </div>
                  </div>

                  <div className="form-group checkbox">
                    <label htmlFor="agreed">
                      <input
                        type="checkbox"
                        id="agreed"
                        checked={agreed}
                        onChange={(e) => setAgreed(e.target.checked)}
                        required
                      />
                      <span>I agree to the <a href="#terms" className="inline-link">Terms</a> and <a href="#privacy" className="inline-link">Privacy Policy</a></span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="auth-button primary"
                    disabled={loading || !agreed}
                  >
                    <span className="button-icon">→</span>
                    {loading ? 'Sending OTP...' : 'Create Account'}
                  </button>
                </>
              ) : (
                <>
                  <div className="otp-info">
                    <p>Verification code sent to</p>
                    <p className="email-display">{formData.email}</p>
                  </div>

                  <div className="form-group">
                    <label htmlFor="otp">Enter Code</label>
                    <div className="otp-input-wrapper">
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <input
                          key={i}
                          ref={(el) => (window as any)[`otp-input-${i}`] = el}
                          type="text"
                          maxLength={1}
                          value={formData.otp[i] || ''}
                          onChange={(e) => {
                            const newOtp = formData.otp.split('');
                            newOtp[i] = e.target.value.replace(/[^0-9]/g, '');
                            const newOtpStr = newOtp.join('');
                            setFormData(prev => ({
                              ...prev,
                              otp: newOtpStr
                            }));
                            // Auto-advance to next field
                            if (newOtp[i] && i < 5) {
                              const nextInput = (window as any)[`otp-input-${i + 1}`];
                              if (nextInput) nextInput.focus();
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Backspace' && !formData.otp[i] && i > 0) {
                              const prevInput = (window as any)[`otp-input-${i - 1}`];
                              if (prevInput) prevInput.focus();
                            }
                          }}
                          className="otp-input"
                          inputMode="numeric"
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="auth-button primary"
                    disabled={formData.otp.length !== 6}
                  >
                    <span className="button-icon">→</span>
                    Verify & Create
                  </button>

                  <button
                    type="button"
                    className="auth-button secondary"
                    onClick={handleResendOTP}
                    disabled={loading}
                  >
                    {loading ? 'Sending...' : 'Resend Code'}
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
              <span>Already have an account?</span>
            </div>

            <button
              type="button"
              className="auth-button signup-link"
              onClick={onSwitchToLogin}
            >
              Sign In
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

export default Signup;
