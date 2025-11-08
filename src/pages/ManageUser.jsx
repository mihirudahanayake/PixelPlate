import React, { useState, useEffect } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { useNavigate } from "react-router-dom";
import "./Pages.css";

// Change this to your deployed function URL
const FUNCTION_URL = "https://us-central1-YOUR_PROJECT.cloudfunctions.net/manageUser";

async function manageUser(uid, action) {
  const response = await fetch(FUNCTION_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ uid, action }),
  });
  const text = await response.text();
  alert(text);
}

const ManageUser = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const snapshot = await getDocs(collection(db, "users"));
        const userList = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id
        }));
        setUsers(userList);
      } catch (e) {
        alert("Error fetching users: " + e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const filteredUsers = users.filter(user =>
    user.email?.toLowerCase().includes(search.toLowerCase()) ||
    user.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-container">
      <div className="admin-header-section">
        <button className="admin-back-btn" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h2 className="admin-title">Manage Users</h2>
      </div>
      <div style={{ marginBottom: 24 }}>
        <input
          type="text"
          placeholder="Search user by email or name..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="admin-input"
          style={{ maxWidth: 400 }}
        />
      </div>
      {loading ? (
        <p>Loading...</p>
      ) : filteredUsers.length === 0 ? (
        <p>No users found.</p>
      ) : (
        <div className="admin-grid">
          {filteredUsers.map(user => (
            <div key={user.id} className="admin-card">
              <h3 className="admin-card-name">{user.name || user.email || "Unnamed"}</h3>
              <p className="admin-card-category"><b>Email:</b> {user.email}</p>
              <p className="admin-card-category"><b>UID:</b> {user.uid || user.id}</p>
              <div style={{ marginTop: 9 }}>
                <button
                  onClick={() => manageUser(user.uid || user.id, "enable")}
                  style={{ marginRight: 8, background: "#1aa964", color: "#fff", borderRadius: 4, padding: "5px 15px", fontWeight: 600 }}
                >Enable</button>
                <button
                  onClick={() => manageUser(user.uid || user.id, "disable")}
                  style={{ marginRight: 8, background: "#c23b3b", color: "#fff", borderRadius: 4, padding: "5px 15px", fontWeight: 600 }}
                >Disable</button>
                <button
                  onClick={() => manageUser(user.uid || user.id, "delete")}
                  style={{ background: "#777", color: "#fff", borderRadius: 4, padding: "5px 15px", fontWeight: 600 }}
                >Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageUser;
