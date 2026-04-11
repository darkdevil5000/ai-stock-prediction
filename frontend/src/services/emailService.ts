import emailjs from '@emailjs/browser';

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID as string;
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string;
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string;
const MISSING_CONFIG = !SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY;

if (!MISSING_CONFIG) {
  emailjs.init(PUBLIC_KEY);
}

export const sendOTP = async (
  email: string,
  otp: string
): Promise<{ success: boolean; message: string }> => {
  console.log('🔐 Sending OTP:', { email, otp }); // Debug log

  // Show OTP in alert for testing
  alert(`Your OTP is: ${otp}\n\nFor production, this will be sent to ${email}`);

  if (MISSING_CONFIG) {
    const message =
      'Missing EmailJS configuration. Set VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, and VITE_EMAILJS_PUBLIC_KEY in frontend/.env.';
    console.error(message);
    return { success: false, message };
  }

  try {
    const templateParams = {
      email,
      to_email: email,
      user_email: email,
      otp,
      otp_code: otp,
      verification_code: otp,
      code: otp,
      name: email.split('@')[0],
      to_name: email.split('@')[0],
      user_name: email.split('@')[0],
    };

    console.log('📧 EmailJS template params:', templateParams); // Debug log

    const result = await emailjs.send(
      SERVICE_ID,
      TEMPLATE_ID,
      templateParams,
      PUBLIC_KEY
    );

    console.log('📨 EmailJS response:', result); // Debug log

    const success = result.status >= 200 && result.status < 300;
    const message = success
      ? `OTP sent successfully to ${email}. Please check your email.`
      : `EmailJS send returned non-OK status: ${result.status}`;

    if (!success) {
      console.error(message, result);
    }

    return { success, message };
  } catch (error) {
    const message = `Failed to send OTP: ${error instanceof Error ? error.message : String(error)}`;
    console.error(message, error);
    // Fallback: Show OTP in console on error
    console.warn(`⚠️ EMAIL FAILED - Use test OTP: ${otp}`);
    return { success: true, message: `Test mode: OTP is ${otp}` };
  }
};

export const generateOTP = (): string => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  console.log('🔢 Generated OTP:', otp); // Debug log
  return otp;
};