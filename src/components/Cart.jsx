import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { db } from "../firebase/firebaseConfig";
import { doc, getDoc, updateDoc, addDoc, collection } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import './Pages.css';

const Cart = ({ userId }) => {
  const [items, setItems] = useState([]);

  // Fetch cart contents
  const fetchCart = async () => {
    const cartRef = doc(db, "carts", userId);
    const snap = await getDoc(cartRef);
    if (snap.exists()) setItems(snap.data().items);
  };

  // Remove an item from cart
  const removeItem = async (id) => {
    const cartRef = doc(db, "carts", userId);
    const updated = items.filter(item => item.id !== id);
    await updateDoc(cartRef, { items: updated });
    setItems(updated);
  };

  // Total price
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Checkout - creates an order in Firestore
  const handleCheckout = async () => {
    const auth = getAuth();
    const currentUser = auth.currentUser;

    if (!currentUser || !currentUser.email) {
      alert('You must be logged in to checkout!');
      return;
    }

    if (items.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    // Create order object formatted for OrderHistory
    const orderObj = {
      orderId: 'ORD-' + Math.random().toString(36).substr(2, 9),
      userEmail: currentUser.email,
      items: items.map(item => ({
        name: item.name,
        category: item.category || "",
        quantity: item.quantity,
        price: item.price
      })),
      tableNumber: 1,                        // Customize as needed
      paymentMethod: "cash",                 // Or get from user input
      status: "pending cash",
      totalAmount: total,
      createdAt: { seconds: Date.now() / 1000 }
    };

    try {
      // Add order to 'orders' collection
      await addDoc(collection(db, "orders"), orderObj);

      // Clear the user's cart in Firestore
      const cartRef = doc(db, "carts", userId);
      await updateDoc(cartRef, { items: [] });
      setItems([]);
      alert("Order placed and checked out successfully!");
    } catch (error) {
      alert("Error placing order: " + error.message);
    }
  };

  useEffect(() => { fetchCart(); }, []);

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Your Cart</h2>
      {items.length === 0 ? (
        <p>Your cart is empty</p>
      ) : (
        <div>
          {items.map(item => (
            <div key={item.id} className="flex justify-between items-center border p-2 mb-2 rounded">
              <div>
                <p>{item.name}</p>
                <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
              </div>
              <div className="text-right">
                <p>LKR {item.price * item.quantity}</p>
                <button onClick={() => removeItem(item.id)} className="text-red-500 text-sm">Remove</button>
              </div>
            </div>
          ))}
          <p className="mt-4 font-bold">Total: LKR {total}</p>
          <button onClick={handleCheckout} className="bg-green-500 text-white px-4 py-2 rounded mt-2">Checkout</button>
        </div>
      )}
    </div>
  );
};

export default Cart;
