import React, { useEffect, useState } from "react";
import { auth, db } from "../firebase/firebaseConfig";
import { doc, getDoc, setDoc, updateDoc, increment } from "firebase/firestore";
import {
  onAuthStateChanged,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  signOut,
} from "firebase/auth";
import { useNavigate } from "react-router-dom"; // import useNavigate

const Profile = () => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    email: null,
    fullName: "",
    profilePic: "",
    loyaltyPoints: 0,
  });
  const [editName, setEditName] = useState("");
  const [file, setFile] = useState(null);
  const [previewImg, setPreviewImg] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");

  const navigate = useNavigate(); // use hook

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile({
        email: null,
        fullName: "",
        profilePic: "",
        loyaltyPoints: 0,
      });
      return;
    }
    const loadProfile = async () => {
      const docRef = doc(db, "users", user.uid);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data();
        setProfile(data);
        setEditName(data.fullName);
        setPreviewImg(null); // clear preview on reload
      } else {
        const defaultProfile = {
          email: user.email,
          fullName: "",
          profilePic: "",
          loyaltyPoints: 0,
        };
        await setDoc(docRef, defaultProfile);
        setProfile(defaultProfile);
        setPreviewImg(null);
      }
    };
    loadProfile();
  }, [user]);

  // Preview the image immediately when user picks a file
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => setPreviewImg(evt.target.result);
      reader.readAsDataURL(file);
    } else {
      setPreviewImg(null);
    }
  };

  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleSave = async () => {
    if (!user) return;
    const docRef = doc(db, "users", user.uid);

    let imageBase64 = profile.profilePic;
    if (file) {
      imageBase64 = await fileToBase64(file);
    }

    const updatedData = {
      fullName: editName,
      profilePic: imageBase64,
    };
    await updateDoc(docRef, updatedData);

    const snap = await getDoc(docRef);
    if (snap.exists()) {
      setProfile(snap.data());
    }
    setFile(null);
    setIsEditing(false);
    setPreviewImg(null);
  };

  const handleCheckout = async () => {
    if (!user) return;
    const docRef = doc(db, "users", user.uid);
    await updateDoc(docRef, { loyaltyPoints: increment(10) });
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      setProfile(snap.data());
    }
  };

  const handleChangePassword = async () => {
    if (!user) return;
    if (newPassword !== confirmPassword) {
      setMessage("❌ New passwords do not match");
      return;
    }
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      setMessage("✅ Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setMessage("❌ " + error.message);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setProfile({
        email: null,
        fullName: "",
        profilePic: "",
        loyaltyPoints: 0,
      });
    } catch (error) {
      console.error("Logout error:", error.message);
    }
  };

  // 🚨 Show message if not logged in
  if (!user) {
    return (
      <div className="profile-container">
        <h2 className="profile-title">Please log in to view your profile</h2>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <div className="profile-header-row">
        <h2 className="profile-title">User Profile</h2>
      </div>

      <div className="profile-avatar-wrap">
        {(previewImg || profile.profilePic) ? (
          <img
            src={previewImg || profile.profilePic}
            alt="Profile"
            className="profile-avatar-img"
          />
        ) : (
          <div className="profile-no-avatar">No profile picture yet</div>
        )}
      </div>

      <div className="profile-info">
        <span className="profile-info-label">Email:</span>
        {profile.email || "null"}
      </div>

      {!isEditing ? (
        <>
          <div className="profile-info">
            <span className="profile-info-label">Full Name:</span>
            {profile.fullName}
          </div>
          <div className="profile-loyalty-section">
            <div className="profile-loyalty-title">Loyalty Points</div>
            <div>{profile.loyaltyPoints}</div>
          </div>
          <div className="profile-buttons">
            <button className="profile-btn" onClick={() => setIsEditing(true)}>
              Edit Profile
            </button>
            {/* Add this button below */}
            <button
              className="profile-btn"
              onClick={() => navigate("/OrderHistory")} // <-- Navigate to OrderHistory route
              style={{ marginLeft: "8px" }}
            >
              View Order History
            </button>
          </div>
        </>
      ) : (
        <div className="profile-edit-wrap">
          <div>
            <label className="profile-edit-label">Full Name:</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="profile-edit-input"
            />
          </div>
          <div>
            <label className="profile-edit-label">Change Profile Picture:</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="profile-edit-input"
            />
          </div>
          <div className="profile-buttons">
            <button className="profile-btn save" onClick={handleSave}>Save</button>
            <button
              className="profile-btn cancel"
              onClick={() => { setIsEditing(false); setPreviewImg(null); }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="profile-password-wrap">
        <h3>Change Password</h3>
        <input
          type="password"
          placeholder="Current Password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="profile-edit-input"
        />
        <input
          type="password"
          placeholder="New Password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="profile-edit-input"
        />
        <input
          type="password"
          placeholder="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="profile-edit-input"
        />
        <button className="profile-btn password" onClick={handleChangePassword}>
          Update Password
        </button>
        {message && (
          <div className={`profile-message${message.includes("✅") ? " success" : ""}`}>
            {message}
          </div>
        )}
      </div>
      <div className="lgout">
        <button className="logout-button logout" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </div>
  );
};

export default Profile;
