import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { db, auth } from "../firebase/firebaseConfig";
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  increment,
  query,
  where,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import "./Pages.css";

const ADMIN_UID = "jgWMyE1HxHXlvCZczKL9Yk2qP3K2"; // Your Admin UID

const statusColors = {
  completed: "#1aa964",
  cancelled: "#c23b3b",
  pending: "#cf9810",
  "pending cash": "#1976d2",
};

function isOrderInRange(order, start, end) {
  if (!order.createdAt) return false;
  const orderDate = new Date(order.createdAt.seconds * 1000);
  if (start && orderDate < new Date(start)) return false;
  if (end && orderDate > new Date(end + "T23:59:59")) return false;
  return true;
}

export default function OrdersAdmin() {
  const [orders, setOrders] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      if (u) {
        setUser(u);
        setIsAdmin(u.uid === ADMIN_UID);
      } else {
        setUser(null);
        setIsAdmin(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchOrders = async () => {
    const querySnapshot = await getDocs(collection(db, "orders"));
    const data = querySnapshot.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));
    // Sort by time (newest first)
    data.sort((a, b) => {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    });
    setOrders(data);
    setFiltered(data);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    const term = search.toLowerCase();
    let result = orders;

    if (statusFilter !== "all") {
      result = result.filter((o) => o.status === statusFilter);
    }
    if (term) {
      result = result.filter(
        (o) =>
          o.orderId?.toLowerCase().includes(term) ||
          o.userEmail?.toLowerCase().includes(term) ||
          o.tableNumber?.toLowerCase().includes(term)
      );
    }
    if (startDate || endDate) {
      result = result.filter((o) => isOrderInRange(o, startDate, endDate));
    }
    setFiltered(result);
  }, [search, statusFilter, orders, startDate, endDate]);

  const handleStatusChange = async (orderId, newStatus, order) => {
    try {
      const orderRef = doc(db, "orders", orderId);
      await updateDoc(orderRef, { status: newStatus });
      if (newStatus === "completed" && order.status !== "completed") {
        const pointsToAdd = Math.floor(order.totalAmount / 100);
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("email", "==", order.userEmail));
        const userSnapshot = await getDocs(q);
        if (!userSnapshot.empty) {
          const userDoc = userSnapshot.docs[0];
          const userDocRef = doc(db, "users", userDoc.id);
          await updateDoc(userDocRef, {
            loyaltyPoints: increment(pointsToAdd),
          });
          alert(
            `Order status updated to ${newStatus}\nAdded ${pointsToAdd} loyalty points to ${order.userEmail}`
          );
        } else {
          alert(
            `Order status updated to ${newStatus}\nWarning: User profile not found for ${order.userEmail}`
          );
        }
      } else {
        alert(`Order status updated to ${newStatus}`);
      }
      fetchOrders();
    } catch (err) {
      console.error("Failed to update order:", err);
      alert("Error: " + err.message);
    }
  };

  if (!user)
    return (
      <div className="admin-container" style={{ marginTop: "100px" }}>
        <p style={{ textAlign: "center", fontSize: "18px", color: "#777" }}>
          Please log in as admin.
        </p>
      </div>
    );

  if (!isAdmin)
    return (
      <div className="admin-container" style={{ marginTop: "100px" }}>
        <p style={{ textAlign: "center", color: "#e53935", fontSize: "18px" }}>
          Access denied. Admin only.
        </p>
      </div>
    );

  return (
    <div className="admin-container">
      <div className="admin-header-section">
        <button className="admin-back-btn" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h2 className="admin-title">Orders Dashboard</h2>
      </div>
      <div style={{ marginBottom: "25px" }}>
        <input
          type="text"
          placeholder="Search by Order ID, Email, or Table Number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="admin-input"
          style={{ width: "100%", maxWidth: "500px" }}
        />
      </div>
      {/* Status Filter Buttons */}
      <div className="admin-filter-section">
        <h3 className="admin-items-title">Filter by Status</h3>
        <div className="admin-filter-buttons">
          <button
            className={`admin-filter-btn ${statusFilter === "all" ? "active" : ""}`}
            onClick={() => setStatusFilter("all")}
          >
            All Orders
          </button>
          <button
            className={`admin-filter-btn ${statusFilter === "pending" ? "active" : ""}`}
            onClick={() => setStatusFilter("pending")}
          >
            Pending
          </button>
          <button
            className={`admin-filter-btn ${
              statusFilter === "pending cash" ? "active" : ""
            }`}
            onClick={() => setStatusFilter("pending cash")}
          >
            Pending Cash
          </button>
          <button
            className={`admin-filter-btn ${statusFilter === "completed" ? "active" : ""}`}
            onClick={() => setStatusFilter("completed")}
          >
            Completed
          </button>
          <button
            className={`admin-filter-btn ${statusFilter === "cancelled" ? "active" : ""}`}
            onClick={() => setStatusFilter("cancelled")}
          >
            Cancelled
          </button>
        </div>
      </div>
      {/* Date Range Filter */}
      <div className="admin-date-filter">
        <label>
          From
          <input
            type="date"
            className="admin-date-input"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </label>
        <label>
          To
          <input
            type="date"
            className="admin-date-input"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </label>
        {(startDate || endDate) && (
          <button
            className="admin-date-clear-btn"
            onClick={() => {
              setStartDate("");
              setEndDate("");
            }}
            type="button"
          >
            Clear Dates
          </button>
        )}
      </div>
      <hr className="admin-divider" />
      <div className="admin-grid">
        {filtered.length > 0 ? (
          filtered.map((order) => (
            <div key={order.id} className="admin-card">
              <h3 className="admin-card-name">{order.orderId}</h3>
              <p className="admin-card-category">
                <strong>User:</strong> {order.userEmail}
              </p>
              <p className="admin-card-category">
                <strong>Table:</strong> {order.tableNumber || "N/A"}
              </p>
              <p className="admin-card-category">
                <strong>Status:</strong>{" "}
                <span
                  style={{
                    color: statusColors[order.status] || "#384865",
                    background:
                      order.status === "pending"
                        ? "#fff6e4"
                        : order.status === "pending cash"
                        ? "#e3f2fd"
                        : order.status === "cancelled"
                        ? "#feecef"
                        : order.status === "completed"
                        ? "#eafeed"
                        : "#eee",
                    padding: "2px 15px",
                    borderRadius: "99px",
                    fontWeight: "600",
                    fontSize: "0.98rem",
                  }}
                >
                  {order.status}
                </span>
              </p>
              <p className="admin-card-price">
                Rs. {order.totalAmount?.toFixed(2) || "0.00"}
              </p>
              <p
                className="admin-card-description"
                style={{ fontSize: "13px", color: "#777" }}
              >
                {order.createdAt
                  ? new Date(order.createdAt.seconds * 1000).toLocaleString()
                  : "N/A"}
              </p>
              <div style={{ marginTop: "10px", marginBottom: "10px" }}>
                <strong style={{ fontSize: "14px" }}>Items:</strong>
                <ul style={{ marginTop: "5px", paddingLeft: "20px", fontSize: "13px" }}>
                  {order.items?.map((item, i) => (
                    <li key={i}>
                      {item.name} ({item.category}) — {item.quantity} × Rs.{item.price}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="admin-card-actions">
                <select
                  value={order.status}
                  onChange={(e) => handleStatusChange(order.id, e.target.value, order)}
                  className="admin-input"
                  style={{ width: "100%", padding: "8px" }}
                >
                  <option value="pending">Pending</option>
                  <option value="pending cash">Pending Cash</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          ))
        ) : (
          <p className="admin-no-items">No orders found.</p>
        )}
      </div>
    </div>
  );
}
