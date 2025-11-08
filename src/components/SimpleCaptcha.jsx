import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { FaSyncAlt, FaShieldAlt, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';

export const SimpleCaptcha = forwardRef(({ onVerify }, ref) => {
  const [captchaCode, setCaptchaCode] = useState('');
  const [userInput, setUserInput] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [attempted, setAttempted] = useState(false);

  useEffect(() => {
    generateCaptcha();
  }, []);

  useImperativeHandle(ref, () => ({
    refreshCaptcha: generateCaptcha
  }));

  const generateCaptcha = () => {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    setCaptchaCode(code);
    setUserInput('');
    setIsVerified(false);
    setAttempted(false);
    if (onVerify) onVerify(false);
  };

  const handleVerify = () => {
    setAttempted(true);
    if (userInput.toUpperCase() === captchaCode.toUpperCase()) {
      setIsVerified(true);
      if (onVerify) onVerify(true);
    } else {
      setIsVerified(false);
    }
  };

  const handleInputChange = (e) => {
    setUserInput(e.target.value);
  };

  return (
    <div 
      style={{
        color: '#268bafff',
        border: '2px solid #23a6d5',
        padding: '12px 11px 11px 11px',
        borderRadius: '7px',
        marginBottom: '12px',
        background: 'linear-gradient(115deg,#f3fafc 60%,#e8faff 100%)',
        boxShadow: '0 1px 8px rgba(35,166,213,0.09)',
        maxWidth: 220,
        minWidth: 200
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 7 }}>
        <FaShieldAlt style={{ color: '#23a6d5', fontSize: '14px', marginRight: 7 }} />
        <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Verification</span>
      </div>

      <div 
        style={{
          background: '#eef4f6',
          padding: '7px 0',
          borderRadius: '5px',
          marginBottom: '10px',
          textAlign: 'center',
          letterSpacing: '4px',
          fontSize: '15px',
          fontWeight: 'bold',
          fontFamily: 'monospace',
          userSelect: 'none',
          border: '2px solid #b4d9e5'
        }}
      >
        {captchaCode}
      </div>

      <button
        type="button"
        title="Refresh Captcha"
        onClick={generateCaptcha}
        style={{
          padding: '3.5px 12px 3.5px 7px',
          background: '#e8f0fe',
          border: '1px solid #90c2d6',
          borderRadius: '5px',
          cursor: 'pointer',
          marginBottom: '7px',
          fontSize: '12px',
          fontWeight: 600,
          color: '#23a6d5',
          display: 'inline-flex',
          alignItems: 'center',
          transition: 'background .3s'
        }}
      >
        <FaSyncAlt style={{ marginRight: 5, fontSize: '13px' }} />
        Refresh
      </button>

      <input
        type="text"
        value={userInput}
        onChange={handleInputChange}
        placeholder="Type code above"
        style={{
          width: '93%',
          padding: '6px',
          borderRadius: '5px',
          border: '1.5px solid #b4d9e5',
          marginBottom: '7px',
          fontSize: '12px',
          outline: 'none'
        }}
      />

      <button
        type="button"
        onClick={handleVerify}
        disabled={isVerified}
        style={{
          width: '100%',
          padding: '6px',
          backgroundColor: isVerified ? '#34b76e' : '#23a6d5',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: isVerified ? 'not-allowed' : 'pointer',
          fontSize: '13px',
          fontWeight: 700,
          letterSpacing: '1px'
        }}
      >
        {isVerified 
          ? <><FaCheckCircle style={{ marginRight: 4, fontSize: '13px' }} /> Verified</>
          : <><FaShieldAlt style={{ marginRight: 4, fontSize: '13px' }}/>Verify</>
        }
      </button>
      {attempted && !isVerified && (
        <div style={{ color: '#b51749', marginTop: '7px', display: 'flex', alignItems: 'center', fontSize: '11.5px', fontWeight: 600 }}>
          <FaExclamationTriangle style={{ marginRight: 5, fontSize: '13px' }} />
          CAPTCHA incorrect
        </div>
      )}
    </div>
  );
});
