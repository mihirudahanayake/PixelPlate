import React, { useRef, useState, useEffect } from 'react';
import emailjs from 'emailjs-com';
import { SimpleCaptcha } from '../components/SimpleCaptcha';
import { auth } from '../firebase/firebaseConfig'; // Import your Firebase config here
import './Pages.css';

const Contact = () => {
  const formRef = useRef();
  const captchaRef = useRef();
  const [status, setStatus] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [user, setUser] = useState(null);

  // Get current user (subscribe to Firebase Auth)
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(u => setUser(u));
    return () => unsubscribe();
  }, []);

  const handleCaptchaVerify = (verified) => {
    setCaptchaVerified(verified);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) {
      setStatus('Please log in first.');
      return;
    }
    if (!captchaVerified) {
      setStatus('⚠️ Please verify the CAPTCHA first.');
      return;
    }
    setIsSubmitting(true);
    emailjs
      .sendForm(
        'service_06mc7re',
        'template_o2fbim9',
        formRef.current,
        'XFk9UskFe_CcfBuNs'
      )
      .then(() => {
        setStatus('✅ Message sent successfully!');
        formRef.current.reset();
        setCaptchaVerified(false);
        captchaRef.current.refreshCaptcha(); // Refresh CAPTCHA after sending mail
        setIsSubmitting(false);
        setTimeout(() => setStatus(''), 3000);
      })
      .catch((error) => {
        console.error('Error:', error);
        setStatus('❌ Failed to send message.');
        setIsSubmitting(false);
      });
  };

  return (
    <section className='contact-bg'>
    <div className="contact-container">
      <h2>Contact Us</h2>
      <form ref={formRef} onSubmit={handleSubmit} className="contact-form">
        <input
          type="text"
          name="user_name"
          placeholder="Your Name"
          required
          className="contact-input"
          disabled
          value={user ? user.displayName || '' : ''}
        />
        <input
          type="email"
          name="user_email"
          placeholder="Your Email"
          required
          className="contact-input"
          disabled
          value={user ? user.email || '' : ''}
        />
        <textarea
          name="message"
          placeholder="Your Message"
          rows="5"
          required
          className="contact-textarea"
          disabled={isSubmitting}
        ></textarea>
        <SimpleCaptcha ref={captchaRef} onVerify={handleCaptchaVerify} />
        <button
          type="submit"
          className="contact-button"
          disabled={isSubmitting || !captchaVerified || !user}
        >
          {isSubmitting ? '⏳ Sending...' : '📤 Send Message'}
        </button>
        {!user && (
          <p className="contact-status error">Please log in to contact us.</p>
        )}
        {status && (
          <p
            className={`contact-status ${
              status.includes('✅') ? 'success' : 'error'
            }`}
          >
            {status}
          </p>
        )}
      </form>
    </div></section>
  );
};

export default Contact;
