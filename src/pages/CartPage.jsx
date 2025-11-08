import React, { useEffect, useState } from "react";
import { getCart, updateQuantity } from "../services/cartService";
import { auth, db } from "../firebase/firebaseConfig";
import { collection, addDoc, updateDoc } from "firebase/firestore";
import md5 from "md5";
import { checkLocationAccess } from "../utils/wifiValidator";
import { MdCheckCircle, MdCancel, MdPayment, MdAttachMoney } from 'react-icons/md';
import "./Pages.css";

const CartPage = ({ userId }) => {
  const [cartItems, setCartItems] = useState([]);
  const [user, setUser] = useState(null);
  const [showTableInput, setShowTableInput] = useState(false);
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);
  const [isInRestaurant, setIsInRestaurant] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [checkingLocation, setCheckingLocation] = useState(false);
  const [tableNumber, setTableNumber] = useState("");

  // Load cart and track user
  useEffect(() => {
    const fetch = async () => {
      const items = await getCart(userId);
      setCartItems(items);
    };
    fetch();

    const unsubscribe = auth.onAuthStateChanged((u) => setUser(u));
    return () => unsubscribe();
  }, [userId]);

  const handleQuantityChange = async (id, change) => {
    await updateQuantity(userId, id, change);
    const updatedItems = await getCart(userId);
    setCartItems(updatedItems);
  };

  const totalPrice = cartItems.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0
  );

  const generateOrderId = () => {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en', {
      timeZone: 'Asia/Colombo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    const parts = formatter.formatToParts(now);
    const getPart = (type) => parts.find((p) => p.type === type).value;
    const year = getPart('year');
    const month = getPart('month');
    const day = getPart('day');
    const hour = getPart('hour');
    const minute = getPart('minute');
    const second = getPart('second');
    return `ORDER_${year}${month}${day}_${hour}${minute}${second}`;
  };

  // STEP 1: Check location when user clicks checkout
  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    setCheckingLocation(true);
    setLocationMessage("Checking your location...");

    try {
      const locationResult = await checkLocationAccess();
      
      if (locationResult.allowed) {
        setIsInRestaurant(true);
        setLocationMessage(`${locationResult.message}`);
        // After location verified, show table input
        setShowTableInput(true);
      } else {
        setIsInRestaurant(false);
        setLocationMessage(`${locationResult.message}`);
        alert(`Sorry, you must be in the restaurant area to checkout.\nDistance: ${locationResult.distance} km`);
      }
    } catch (error) {
      console.error("Location check failed:", error);
      setLocationMessage("Location access denied");
      alert("Please enable location access to proceed with checkout. You must be in the restaurant area.");
    } finally {
      setCheckingLocation(false);
    }
  };

  // STEP 2: After table number entered, show payment options
  const handleTableSubmit = () => {
    if (!tableNumber || tableNumber.trim() === "") {
      alert("Please enter a table number");
      return;
    }
    setShowTableInput(false);
    setShowPaymentOptions(true);
  };

  const handleCashPayment = async () => {
    if (!isInRestaurant) {
      alert("You must be in the restaurant area to checkout");
      return;
    }

    setShowPaymentOptions(false);
    const orderId = generateOrderId();
    const amount = totalPrice.toFixed(2);

    try {
      await addDoc(collection(db, "orders"), {
        userEmail: user?.email || "demo@example.com",
        orderId,
        items: cartItems,
        totalAmount: parseFloat(amount),
        tableNumber: tableNumber,
        status: "pending cash",
        createdAt: new Date(),
      });
      alert(`Order placed!\nTable: ${tableNumber}\nPay at counter: Rs ${amount}`);
      setTableNumber("");
    } catch (err) {
      console.error("Error creating cash order:", err);
      alert("Failed to create cash order. Please try again.");
    }
  };

  const handleCardPayment = async () => {
    if (!isInRestaurant) {
      alert("You must be in the restaurant area to checkout");
      return;
    }

    // Check if PayHere is loaded
    if (!window.payhere) {
      alert("Payment gateway not loaded. Please refresh the page and try again.");
      console.error("PayHere SDK not loaded. Make sure the script is in index.html");
      return;
    }

    setShowPaymentOptions(false);
    const orderId = generateOrderId();
    const merchantId = "1229454";
    const merchantSecret = "MzQwMzEwMzA1MjI4MjY0MDY5MTczOTQ1MDYyNDk1MTI4MTAzMzc2Ng==";
    const amount = totalPrice.toFixed(2);
    const currency = "LKR";

    const hash = md5(
      merchantId + orderId + amount + currency + md5(merchantSecret).toUpperCase()
    ).toUpperCase();

    localStorage.setItem("cartItems", JSON.stringify(cartItems));
    localStorage.setItem("userEmail", user?.email || "demo@example.com");
    localStorage.setItem("tableNumber", tableNumber);

    let orderRef;
    try {
      orderRef = await addDoc(collection(db, "orders"), {
        userEmail: user?.email || "demo@example.com",
        orderId,
        items: cartItems,
        totalAmount: parseFloat(amount),
        tableNumber: tableNumber,
        status: "pending",
        createdAt: new Date(),
      });
      console.log("Pending order created in Firestore");
    } catch (err) {
      console.error("Error creating pending order:", err);
      alert("Failed to create order. Please try again.");
      return;
    }

    const payment = {
      sandbox: true,
      merchant_id: merchantId,
      return_url: undefined,
      cancel_url: undefined,
      notify_url: undefined,
      order_id: orderId,
      items: "Food Order",
      amount,
      currency,
      hash,
      first_name: "Test",
      last_name: "User",
      email: user?.email || "demo@example.com",
      phone: "0771234567",
      address: "Colombo",
      city: "Colombo",
      country: "Sri Lanka",
    };

    window.payhere.startPayment(payment);

    window.payhere.onCompleted = async (completedOrderId) => {
      console.log("Payment completed for order:", completedOrderId);
      try {
        await updateDoc(orderRef, {
          status: "pending",
          paymentCompleted: true,
          paidAt: new Date(),
        });
        alert(`Your order has been sent to the admin for review.\nTable: ${tableNumber}\nOrder ID: ${orderId}`);
        setTableNumber("");
      } catch (err) {
        console.error("Error updating order:", err);
      }
    };

    window.payhere.onDismissed = async () => {
      console.log("Payment dismissed by user");
      alert("Payment dismissed");
      try {
        await updateDoc(orderRef, {
          status: "cancelled",
          cancelledAt: new Date(),
        });
      } catch (err) {
        console.error("Error updating order:", err);
      }
    };

    window.payhere.onError = async (error) => {
      console.error("Payment error:", error);
      alert("Payment error: " + error);
      try {
        await updateDoc(orderRef, {
          status: "cancelled",
          errorMessage: error,
          declinedAt: new Date(),
        });
      } catch (err) {
        console.error("Error updating order:", err);
      }
    };
  };

  return (
    <div className="cart-container">
      <h1 className="cart-title">Your Cart</h1>
      
      {/* Location Status Indicator */}
      {locationMessage && (
        <div
          className={`location-status ${
            isInRestaurant ? "location-allowed" : "location-denied"
          }`}
        >
          {isInRestaurant ? (
            <MdCheckCircle style={{ verticalAlign: 'middle', marginRight: '8px' }} />
          ) : (
            <MdCancel style={{ verticalAlign: 'middle', marginRight: '8px' }} />
          )}
          {locationMessage}
        </div>
      )}
      
      {cartItems.length === 0 ? (
        <p className="empty-cart-message">Your cart is empty</p>
      ) : (
        <>
          {cartItems.map((item) => (
            <div key={item.id} className="cart-item">
              <div>
                <h2 className="item-name">{item.name}</h2>
                <p className="item-info">
                  LKR {item.price} × {item.quantity}
                </p>
              </div>
              <div className="quantity-buttons">
                <button
                  className="qty-button"
                  onClick={() => handleQuantityChange(item.id, -1)}
                >
                  -
                </button>
                <button
                  className="qty-button spaced"
                  onClick={() => handleQuantityChange(item.id, 1)}
                >
                  +
                </button>
              </div>
            </div>
          ))}
          
          <div className="cart-total">Total: LKR {totalPrice.toFixed(2)}</div>
          
          <button
            onClick={handleCheckout}
            disabled={checkingLocation}
            className={`checkout-btn ${checkingLocation ? "checking-location" : ""}`}
          >
            {checkingLocation ? "Checking Location..." : "Checkout"}
          </button>
        </>
      )}

      {/* STEP 2: Table Number Modal */}
      {showTableInput && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Select Table Number</h2>
            <div className="table-options">
              {[1, 2, 3, 4].map((num) => (
                <button
                  key={num}
                  className={`table-btn${tableNumber === String(num) ? " selected" : ""}`}
                  onClick={() => setTableNumber(String(num))}
                >
                  <svg height="32" width="32" viewBox="0 0 32 32">
                    <rect x="4" y="10" width="24" height="12" rx="4" fill={tableNumber === String(num) ? "#2563eb" : "#d1d5db"} />
                    <rect x="12" y="6" width="8" height="6" rx="2" fill="#2563eb" />
                    <text x="16" y="20" textAnchor="middle" alignmentBaseline="middle" fontWeight="bold" fontSize="13" fill="#fff">
                      {num}
                    </text>
                  </svg>
                  <span style={{fontSize:"16px",fontWeight:"bold"}}>Table {num}</span>
                </button>
              ))}
            </div>
            <div className="modal-buttons">
              <button className="btn-submit" disabled={!tableNumber} onClick={handleTableSubmit}>
                Continue to Payment
              </button>
              <button className="btn-cancel" onClick={() => {
                setShowTableInput(false);
                setTableNumber("");
              }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Payment Options Modal */}
      {showPaymentOptions && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Select Payment Method</h2>
            <p>Table Number: <strong>{tableNumber}</strong></p>
            <p>Total Amount: <strong>Rs {totalPrice.toFixed(2)}</strong></p>
            <div className="payment-options">
              <button className="payment-btn cash-btn" onClick={handleCashPayment}>
                <MdAttachMoney style={{ verticalAlign: 'middle', marginRight: '8px', fontSize: '24px' }} />
                Pay at Counter
              </button>
              <button className="payment-btn card-btn" onClick={handleCardPayment}>
                <MdPayment style={{ verticalAlign: 'middle', marginRight: '8px', fontSize: '24px' }} />
                Pay Online (Card)
              </button>
            </div>
            <button
              className="btn-cancel"
              onClick={() => {
                setShowPaymentOptions(false);
                setShowTableInput(true);
              }}
            >
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
