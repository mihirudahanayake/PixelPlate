import React, { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db, auth } from "../firebase/firebaseConfig";
import { onAuthStateChanged } from "firebase/auth";
import { addToCart } from "../utils/cartUtils";
import "./Pages.css";

const PopularDish = () => {
  const [popularDishes, setPopularDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState(null);
  const [successMessages, setSuccessMessages] = useState({});

  // Watch for logged-in user
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUserEmail(currentUser ? currentUser.email : null);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const fetchPopularDishes = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "foodItems"));
        const items = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        
        const popular = items.filter(item => item.isPopular === true).slice(0, 6);
        setPopularDishes(popular);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching popular dishes:", error);
        setLoading(false);
      }
    };

    fetchPopularDishes();
  }, []);

  const handleAddToCart = (item) => {
    if (!userEmail) {
      alert("⚠️ Please log in to add items to cart");
      return;
    }
    
    addToCart(userEmail, item); // Use email as userId - SAME AS YOUR FOODLIST
    
    // Show success message
    setSuccessMessages(prev => ({ ...prev, [item.id]: true }));
    setTimeout(() => {
      setSuccessMessages(prev => ({ ...prev, [item.id]: false }));
    }, 2000);
  };

  if (loading) {
    return (
      <div className="popular-dish">
        <p style={{ textAlign: 'center', padding: '40px' }}>Loading popular dishes...</p>
      </div>
    );
  }

  if (popularDishes.length === 0) {
    return (
      <div className="popular-dish">
        <h2>POPULAR DISH</h2>
        <p style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
          No popular dishes selected yet. Admin can mark dishes as popular.
        </p>
      </div>
    );
  }

  return (
    <div className="popular-dish"> 
      <h2>POPULAR DISH</h2>
      <div className="dish-container">
        {popularDishes.map((dish) => (
          <div key={dish.id} className="dish-card">
            <img src={dish.image} alt={dish.name} />
            <div className="dish-info">
              <div className="order-info">
                <h3>{dish.name}</h3>
                <p>{dish.description}</p>
                <p className="price">Rs. {dish.price}</p>
                
                {successMessages[dish.id] && (
                  <p className="success">Added to cart successfully!</p>
                )}
              </div>
              <button 
                className="order-btn" 
                onClick={() => handleAddToCart(dish)}
              >
                Add to Cart
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PopularDish;
