import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../firebase/firebaseConfig';
import cartImg from '../images/cart.png';
import logoImg from '../images/logo.png';
import { MdPerson } from 'react-icons/md';

// Admin UID
const ADMIN_UID = "jgWMyE1HxHXlvCZczKL9Yk2qP3K2";

const Header = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
      if (user && user.uid === ADMIN_UID) {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Detect background brightness
  useEffect(() => {
    const detectBackgroundBrightness = () => {
      const header = document.querySelector('.nav-header');
      if (!header) return;
      
      const bgColor = window.getComputedStyle(header).backgroundColor;
      const rgb = bgColor.match(/\d+/g);
      
      if (rgb && rgb.length >= 3) {
        const brightness = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000;
        
        if (brightness > 128) {
          document.body.classList.add('light-bg');
          document.body.classList.remove('dark-bg');
        } else {
          document.body.classList.add('dark-bg');
          document.body.classList.remove('light-bg');
        }
      }
    };

    detectBackgroundBrightness();
    window.addEventListener('resize', detectBackgroundBrightness);
    
    return () => window.removeEventListener('resize', detectBackgroundBrightness);
  }, []);

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
  };

  const getUserDisplayName = () => {
    if (!user) return '';
    
    if (user.displayName) {
      return user.displayName;
    } else if (user.email) {
      const emailName = user.email.split('@')[0];
      return emailName.charAt(0).toUpperCase() + emailName.slice(1);
    }
    return 'User';
  };

  return (
    <nav className="nav-header">
      <div className="menu-icon" onClick={toggleMenu}>
        <div className={`bar ${menuOpen ? 'change' : ''}`}></div>
        <div className={`bar ${menuOpen ? 'change' : ''}`}></div>
        <div className={`bar ${menuOpen ? 'change' : ''}`}></div>
      </div>

      <div className="logo">
        <img src={logoImg} alt="Restaurant Logo" />
      </div>

      <ul className={`nav-links ${menuOpen ? 'show' : ''}`}>
        <li><Link to="/home">Home</Link></li>
        <li><Link to="/popular">Popular Dishes</Link></li>
        <li><Link to="/foodMenu">Food Menu</Link></li>
        <li><Link to="/contact">Contact Us</Link></li>
        <li><Link to="/about">About</Link></li>
        
        {isAdmin && (
          <li><Link to="/admin">Admin Panel</Link></li>
        )}
        
        {user ? (
          <li>
            <Link to="/profile" className="profile-link">
              <MdPerson style={{ verticalAlign: 'middle', marginRight: '5px' }} />
              <span className="user-name">{getUserDisplayName()}</span>
            </Link>
          </li>
        ) : (
          <>
            <li><Link to="/signup">Sign Up</Link></li>
            <li><Link to="/login">Login</Link></li>
          </>
        )}
      </ul>

      <Link to="/cart">
        <div className="cart-icon">
          <img src={cartImg} alt="Cart" />
        </div>
      </Link>
    </nav>
  );
};

export default Header;
