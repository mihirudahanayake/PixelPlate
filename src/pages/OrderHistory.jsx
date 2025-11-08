import React, { useEffect, useState } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import "./Pages.css";

const ORDER_STATUSES = [
  { label: "All", value: "all" },
  { label: "Completed", value: "completed" },
  { label: "Pending", value: "pending" },
  { label: "Pending Cash", value: "pending cash" },
  { label: "Cancelled", value: "cancelled" }
];

function isOrderInRange(order, start, end) {
  if (!order.createdAt) return false;
  const orderDate = new Date(order.createdAt.seconds * 1000);
  if (start && orderDate < new Date(start)) return false;
  if (end && orderDate > new Date(end)) return false;
  return true;
}

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [startDate, setStartDate] = useState(""); // yyyy-mm-dd
  const [endDate, setEndDate] = useState("");

  const auth = getAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        await fetchOrders(currentUser.email);
      } else {
        setUser(null);
      }
    });
    return () => unsubscribe();
  }, [auth]);

  const fetchOrders = async (email) => {
    try {
      const ordersRef = collection(db, "orders");
      const q = query(
        ordersRef,
        where("userEmail", "==", email),
        orderBy("createdAt", "desc")
      );
      const querySnapshot = await getDocs(q);
      const orderList = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setOrders(orderList);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filtering orders by status AND date range
  const filteredOrders = orders.filter((order) => {
    const statusMatch =
      statusFilter === "all"
        ? true
        : order.status?.toLowerCase() === statusFilter;
    const dateMatch = isOrderInRange(order, startDate, endDate);
    return statusMatch && dateMatch;
  });

  if (!user) {
    return (
      <div className="order-history-page">
        <div className="order-history-main">
          <p className="order-history-empty-msg">Please log in to view your orders.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <p className="order-history-empty-msg">Loading your orders...</p>;
  }

  return (
    <div className="order-history-page">
      <div className="order-history-main">
        <div className="order-history-heading-row">
          <h1 className="order-history-title">Order History</h1>
        </div>
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {ORDER_STATUSES.map((status) => (
              <button
                key={status.value}
                className={`order-history-status ${
                  statusFilter === status.value
                    ? "order-history-status-active"
                    : ""
                }`}
                style={{
                  border: statusFilter === status.value ? "2px solid #1aa964" : "1px solid #ced3da",
                  cursor: "pointer",
                  background: statusFilter === status.value ? "#eafeed" : "#fbfbfc",
                  color: statusFilter === status.value ? "#1aa964" : "#384865",
                  transition: "0.2s"
                }}
                onClick={() => setStatusFilter(status.value)}
              >
                {status.label}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 18, display: "flex", gap: "10px", alignItems: "center" }}>
<div className="order-history-date-filter">
  <label>
    From{" "}
    <input
      type="date"
      className="order-history-date-input"
      value={startDate}
      onChange={e => setStartDate(e.target.value)}
    />
  </label>
  <label>
    To{" "}
    <input
      type="date"
      className="order-history-date-input"
      value={endDate}
      onChange={e => setEndDate(e.target.value)}
    />
  </label>
  {(startDate || endDate) && (
    <button
      className="order-history-date-clear-btn"
      onClick={() => { setStartDate(""); setEndDate(""); }}
      type="button"
    >
      Clear Dates
    </button>
  )}
</div>
          </div>
        </div>
        {filteredOrders.length === 0 ? (
          <p className="order-history-empty-msg">No orders found.</p>
        ) : (
          <div>
            {filteredOrders.map((order) => (
              <div key={order.id} className="order-history-item">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="order-history-id">Order ID: {order.orderId}</p>
                    <p className="order-history-date">
                      {new Date(order.createdAt.seconds * 1000).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`order-history-status
                      ${order.status === "cancelled"
                        ? "order-history-status-cancel"
                        : order.status === "completed"
                        ? "order-history-status-success"
                        : order.status === "pending"
                        ? "order-history-status-pending"
                        : order.status === "pending cash"
                        ? "order-history-status-pending-cash"
                        : ""}`}
                  >
                    {order.status}
                  </span>
                </div>
                <div className="order-history-items-list">
                  {order.items?.map((item, index) => (
                    <div key={index} className="order-history-item-row">
                      <span>
                        {item.name} ({item.quantity})
                      </span>
                      <span>Rs. {item.price}</span>
                    </div>
                  ))}
                </div>
                <div className="order-history-total-row">
                  <span>Total:</span>
                  <span>Rs. {order.totalAmount}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderHistory;
