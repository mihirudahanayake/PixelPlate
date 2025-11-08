import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  collection,
  getDocs,
  updateDoc,
  doc,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { db, auth } from "../firebase/firebaseConfig";
import './Pages.css';

// React Icons
import { 
  MdArrowBack,
  MdStar,
  MdStarBorder,
  MdCheckCircle,
  MdList,
  MdCake,
  MdLocalDrink,
  MdFastfood
} from 'react-icons/md';

// Admin UID
const ADMIN_UID = "jgWMyE1HxHXlvCZczKL9Yk2qP3K2";

export default function ManagePopular() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [foodItems, setFoodItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Auth listener with admin check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        if (u.uid === ADMIN_UID) {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
          navigate('/home');
        }
      } else {
        setUser(null);
        setIsAdmin(false);
        navigate('/login');
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [navigate]);

  // Fetch all food items
  const fetchItems = async () => {
    const querySnapshot = await getDocs(collection(db, "foodItems"));
    const items = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    setFoodItems(items);
  };

  useEffect(() => {
    if (isAdmin) {
      fetchItems();
    }
  }, [isAdmin]);

  // Toggle popular status
  const handleTogglePopular = async (item) => {
    const popularCount = foodItems.filter(i => i.isPopular).length;
    
    // If trying to mark as popular and already have 6
    if (!item.isPopular && popularCount >= 6) {
      alert("Maximum 6 popular dishes allowed! Please unmark another dish first.");
      return;
    }

    try {
      const ref = doc(db, "foodItems", item.id);
      await updateDoc(ref, {
        isPopular: !item.isPopular
      });
      
      alert(item.isPopular ? "Removed from popular dishes" : "Added to popular dishes");
      fetchItems();
    } catch (err) {
      alert("Failed to update: " + err.message);
      console.error(err);
    }
  };

  // Filter items based on selected category
  const getFilteredItems = () => {
    if (selectedCategory === "All") {
      return foodItems;
    }
    return foodItems.filter(item => item.category === selectedCategory);
  };

  if (loading) return <p className="admin-loading">Loading...</p>;

  if (!isAdmin) return null;

  const filteredItems = getFilteredItems();
  const popularCount = foodItems.filter(i => i.isPopular).length;

  return (
    <div className="admin-container">
      <div className="admin-header-section">
        <button onClick={() => navigate('/admin')} className="admin-back-btn">
          <MdArrowBack style={{ verticalAlign: 'middle', marginRight: '5px' }} />
          Back to Admin
        </button>
        <h2 className="admin-title">Manage Popular Dishes</h2>
        <div className="popular-counter">
          <MdCheckCircle style={{ verticalAlign: 'middle', marginRight: '5px' }} />
          {popularCount} / 6 Selected
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="admin-filter-section">
        <h3 className="admin-items-title">Select Popular Dishes (Max 6)</h3>
        <div className="admin-filter-buttons">
          <button
            className={`admin-filter-btn ${selectedCategory === "All" ? "active" : ""}`}
            onClick={() => setSelectedCategory("All")}
          >
            <MdList style={{ verticalAlign: 'middle', marginRight: '5px' }} />
            All ({foodItems.length})
          </button>
          <button
            className={`admin-filter-btn ${selectedCategory === "Desserts" ? "active" : ""}`}
            onClick={() => setSelectedCategory("Desserts")}
          >
            <MdCake style={{ verticalAlign: 'middle', marginRight: '5px' }} />
            Desserts ({foodItems.filter(item => item.category === "Desserts").length})
          </button>
          <button
            className={`admin-filter-btn ${selectedCategory === "Drinks" ? "active" : ""}`}
            onClick={() => setSelectedCategory("Drinks")}
          >
            <MdLocalDrink style={{ verticalAlign: 'middle', marginRight: '5px' }} />
            Drinks ({foodItems.filter(item => item.category === "Drinks").length})
          </button>
          <button
            className={`admin-filter-btn ${selectedCategory === "Dishes" ? "active" : ""}`}
            onClick={() => setSelectedCategory("Dishes")}
          >
            <MdFastfood style={{ verticalAlign: 'middle', marginRight: '5px' }} />
            Dishes ({foodItems.filter(item => item.category === "Dishes").length})
          </button>
        </div>
      </div>

      {/* Food Items Grid */}
      {filteredItems.length === 0 ? (
        <p className="admin-no-items">No items in this category yet.</p>
      ) : (
        <div className="admin-grid">
          {filteredItems.map((item) => (
            <div key={item.id} className={`admin-card ${item.isPopular ? 'popular-selected' : ''}`}>
              <img
                src={item.image}
                alt={item.name}
                className="admin-card-image"
              />
              {item.isPopular && (
                <span className="popular-badge">Popular</span>
              )}
              <h4 className="admin-card-name">{item.name}</h4>
              <p className="admin-card-category">
                <b>Category:</b> {item.category}
              </p>
              <p className="admin-card-description">{item.description}</p>
              <p className="admin-card-price">
                <b>Price:</b> Rs.{item.price}
              </p>
              <button 
                onClick={() => handleTogglePopular(item)} 
                className={`admin-btn-popular-large ${item.isPopular ? 'active' : ''}`}
              >
                {item.isPopular ? <MdStar /> : <MdStarBorder />}
                {item.isPopular ? 'Remove from Popular' : 'Mark as Popular'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
