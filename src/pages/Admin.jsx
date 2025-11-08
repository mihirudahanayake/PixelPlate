import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { db, auth } from "../firebase/firebaseConfig";
import './Pages.css';

// React Icons
import {
  MdRestaurant, MdCake, MdLocalDrink, MdFastfood,
  MdAdd, MdEdit, MdDelete, MdLogout, MdCheckCircle, MdCancel,
  MdList, MdStar
} from 'react-icons/md';

// Admin UID
const ADMIN_UID = "jgWMyE1HxHXlvCZczKL9Yk2qP3K2";

export default function Admin() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [foodItems, setFoodItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [newItem, setNewItem] = useState({
    name: "",
    category: "Desserts",
    description: "",
    price: "",
    image: "",
  });
  const [editId, setEditId] = useState(null);

  // Popup states for new orders
  const [newOrderPopup, setNewOrderPopup] = useState(false);
  const [latestOrderId, setLatestOrderId] = useState(null);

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

    // Set latest order ID for popup
    const ordersSnapshot = await getDocs(collection(db, "orders"));
    const orders = ordersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    // Sort newest first
    orders.sort((a, b) => ((b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
    if (orders.length > 0) setLatestOrderId(orders[0].id);
  };

  useEffect(() => {
    if (isAdmin) {
      fetchItems();
    }
  }, [isAdmin]);

  // Polling for new orders
  useEffect(() => {
    if (!isAdmin) return;
    const pollOrders = setInterval(async () => {
      const querySnapshot = await getDocs(collection(db, "orders"));
      const data = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      data.sort((a, b) => ((b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
      if (data.length > 0 && data[0].id !== latestOrderId) {
        if (latestOrderId) setNewOrderPopup(true);
        setLatestOrderId(data[0].id);
      }
    }, 8000);
    return () => clearInterval(pollOrders);
  }, [isAdmin, latestOrderId]);

  // Convert image to Base64
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onloadend = () =>
      setNewItem((prev) => ({ ...prev, image: reader.result }));
    if (file) reader.readAsDataURL(file);
  };

  // Add new item
  const handleAddItem = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, "foodItems"), {
        ...newItem,
        price: Number(newItem.price),
        isPopular: false
      });
      alert("Item added successfully!");
      setNewItem({
        name: "",
        category: "Desserts",
        description: "",
        price: "",
        image: "",
      });
      fetchItems();
    } catch (err) {
      alert("Failed to add item: " + err.message);
      console.error(err);
    }
  };

  // Update item
  const handleUpdateItem = async (e) => {
    e.preventDefault();
    try {
      const ref = doc(db, "foodItems", editId);
      await updateDoc(ref, {
        ...newItem,
        price: Number(newItem.price),
      });
      alert("Item updated successfully!");
      setEditId(null);
      setNewItem({
        name: "",
        category: "Desserts",
        description: "",
        price: "",
        image: "",
      });
      fetchItems();
    } catch (err) {
      alert("Failed to update: " + err.message);
      console.error(err);
    }
  };

  // Delete item
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    try {
      await deleteDoc(doc(db, "foodItems", id));
      alert("Item deleted successfully!");
      fetchItems();
    } catch (err) {
      alert("Delete failed: " + err.message);
      console.error(err);
    }
  };

  // Load data for editing
  const handleEdit = (item) => {
    setEditId(item.id);
    setNewItem({
      name: item.name,
      category: item.category,
      description: item.description,
      price: item.price,
      image: item.image,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Logout
  const handleLogout = () => {
    signOut(auth);
    navigate('/login');
  };

  // Filter items based on selected category
  const getFilteredItems = () => {
    if (selectedCategory === "All") return foodItems;
    return foodItems.filter(item => item.category === selectedCategory);
  };

  if (loading) return <p className="admin-loading">Loading...</p>;
  if (!isAdmin) return null;
  const filteredItems = getFilteredItems();

  return (
    <div className="admin-container">
      {newOrderPopup && (
        <div className="admin-popup">
          <strong>New order received!</strong>
          <button
            onClick={() => setNewOrderPopup(false)}
            className="admin-popup-close">×</button>
        </div>
      )}

      <h2 className="admin-title">
        <MdRestaurant style={{ verticalAlign: 'middle', marginRight: '10px' }} />
        Food Items Admin Panel
      </h2>
      <div className="admin-user-info">
        <p>Hello, {user?.email}</p>
        <p className="admin-badge">
          <MdCheckCircle style={{ verticalAlign: 'middle', marginRight: '5px' }} />
          Admin Access
        </p>
      </div>
      <div className="admin-nav-section">
        <Link to="/ManagePopular" className="admin-nav-btn">
          <MdStar style={{ verticalAlign: 'middle', marginRight: '8px' }} />
          Manage Popular Dishes
        </Link>
        <Link to="/OrdersAdmin" className="admin-nav-btn" style={{marginLeft: '10px'}}>
          <MdList style={{ verticalAlign: 'middle', marginRight: '5px' }} />
          View Orders
        </Link>
        <Link to="/ManageUser" className="admin-nav-btn" style={{marginLeft: '10px'}}>
          <MdCheckCircle style={{ verticalAlign: 'middle', marginRight: '5px' }} />
          Manage Users
        </Link>

      </div>
      <form onSubmit={editId ? handleUpdateItem : handleAddItem} className="admin-form">
        <h3 className="admin-form-title">
          {editId ? (
            <>
              <MdEdit style={{ verticalAlign: 'middle', marginRight: '8px' }} />
              Edit Item
            </>
          ) : (
            <>
              <MdAdd style={{ verticalAlign: 'middle', marginRight: '8px' }} />
              Add New Item
            </>
          )}
        </h3>
        <input type="text" placeholder="Name" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} required className="admin-input" />
        <select value={newItem.category} onChange={(e) => setNewItem({ ...newItem, category: e.target.value })} className="admin-input">
          <option value="Desserts">Desserts</option>
          <option value="Drinks">Drinks</option>
          <option value="Dishes">Dishes</option>
        </select>
        <input type="text" placeholder="Description" value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} required className="admin-input" />
        <input type="number" placeholder="Price" value={newItem.price} onChange={(e) => setNewItem({ ...newItem, price: e.target.value })} required className="admin-input" />
        <input type="file" accept="image/*" onChange={handleImageUpload} className="admin-file-input" />
        {newItem.image && (
          <img src={newItem.image} alt="preview" className="admin-image-preview" />
        )}
        <button type="submit" className="admin-btn-primary">
          {editId ? "Update Item" : "Add Item"}
        </button>
        {editId && (
          <button type="button" onClick={() => {
            setEditId(null);
            setNewItem({
              name: "",
              category: "Desserts",
              description: "",
              price: "",
              image: "",
            });
          }} className="admin-btn-cancel">
            <MdCancel style={{ verticalAlign: 'middle', marginRight: '5px' }} /> Cancel Edit
          </button>
        )}
      </form>
      <hr className="admin-divider" />
      <div className="admin-filter-section">
        <h3 className="admin-items-title">
          <MdList style={{ verticalAlign: 'middle', marginRight: '8px' }} />
          Food Items ({filteredItems.length})
        </h3>
        <div className="admin-filter-buttons">
          <button className={`admin-filter-btn ${selectedCategory === "All" ? "active" : ""}`}
            onClick={() => setSelectedCategory("All")}>
            <MdList style={{ verticalAlign: 'middle', marginRight: '5px' }} />
            All ({foodItems.length})
          </button>
          <button className={`admin-filter-btn ${selectedCategory === "Desserts" ? "active" : ""}`}
            onClick={() => setSelectedCategory("Desserts")}>
            <MdCake style={{ verticalAlign: 'middle', marginRight: '5px' }} />
            Desserts ({foodItems.filter(item => item.category === "Desserts").length})
          </button>
          <button className={`admin-filter-btn ${selectedCategory === "Drinks" ? "active" : ""}`}
            onClick={() => setSelectedCategory("Drinks")}>
            <MdLocalDrink style={{ verticalAlign: 'middle', marginRight: '5px' }} />
            Drinks ({foodItems.filter(item => item.category === "Drinks").length})
          </button>
          <button className={`admin-filter-btn ${selectedCategory === "Dishes" ? "active" : ""}`}
            onClick={() => setSelectedCategory("Dishes")}>
            <MdFastfood style={{ verticalAlign: 'middle', marginRight: '5px' }} />
            Dishes ({foodItems.filter(item => item.category === "Dishes").length})
          </button>
        </div>
      </div>
      {filteredItems.length === 0 ? (
        <p className="admin-no-items">No items in this category yet.</p>
      ) : (
        <div className="admin-grid">
          {filteredItems.map((item) => (
            <div key={item.id} className="admin-card">
              <img src={item.image} alt={item.name} className="admin-card-image" />
              <h4 className="admin-card-name">{item.name}</h4>
              <p className="admin-card-category">
                <b>Category:</b> {item.category}
              </p>
              <p className="admin-card-description">{item.description}</p>
              <p className="admin-card-price">
                <b>Price:</b> Rs.{item.price}
              </p>
              <div className="admin-card-actions">
                <button onClick={() => handleEdit(item)} className="admin-btn-edit">
                  <MdEdit style={{ verticalAlign: 'middle', marginRight: '5px' }} />Edit
                </button>
                <button onClick={() => handleDelete(item.id)} className="admin-btn-delete">
                  <MdDelete style={{ verticalAlign: 'middle', marginRight: '5px' }} />Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
