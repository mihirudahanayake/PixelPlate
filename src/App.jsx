import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import HomePage from './pages/homePage';
import PopularDish from './pages/PopularDish';
import LandingPage from './pages/LandingPage';
import MenuPage from './pages/MenuPage';
import FoodMenu from './pages/FoodMenu';
import Order from './pages/order';
import OrderPage from './pages/OrderPage';
import CartPage from './pages/CartPage';
import FoodList from './components/FoodList';
import Login from './pages/login';
import Signup from './pages/Signup';
import About from './pages/about';
import Contact from './pages/Contact';
import Footer from './components/Footer';
import Profile from './pages/profile';
import Admin from './pages/Admin';
import ManagePopular from './pages/ManagePopular';
import OrdersAdmin from './pages/OrdersAdmin';
import OrderHistory from './pages/OrderHistory';
import ManageUser from './pages/ManageUser';


// Firebase Auth
import { auth } from './firebase/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';

function App() {
  const [userId, setUserId] = useState(null); // email of logged-in user

  useEffect(() => {
    // Listen for login/logout
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUserId(user ? user.email : null); // use email as userId
    });
    return () => unsubscribe();
  }, []);

  return (
    <Router>
      <Header />
      <Routes>
        {/* Home page view */}
        <Route path="/" element={
          <>
            <HomePage />
            <PopularDish />
            <MenuPage />
          </>
        } />
        <Route path="/home" element={
          <>
            <HomePage />
            <PopularDish />
            <MenuPage />
          </>
        } />
        {/* Individual pages */}
        <Route path="/popular" element={<PopularDish />} />
        <Route path="/foodMenu" element={<MenuPage />} />
        <Route path="/order" element={<Order />} />
        <Route path="/order/:id" element={<OrderPage />} />
        {/* Pass dynamic userId (email) to cart */}
        <Route path="/cart" element={<CartPage userId={userId} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/ManagePopular" element={<ManagePopular />} />
        <Route path="/OrdersAdmin" element={<OrdersAdmin />} />
        <Route path="/OrderHistory" element={<OrderHistory />} />
        <Route path="/ManageUser" element={<ManageUser />} />
      </Routes>
      <Footer />
    </Router>
  );
}

export default App;
