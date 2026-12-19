import React, { use } from 'react'
import { useState } from 'react'
import axios from 'axios'
import { useNavigate } from "react-router-dom";



function RegisterPage() {

    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [email, setEmail] = useState("");
    const [role, setRole] = useState("");

    const handleRegister = async (e) => {
        e.preventDefault();

        if (!username.trim() || !password || !email.trim()) {
            alert("All fields are required");
            return;
        }

        if (username.trim().length < 3) {
            alert("Username must contain at least 3 characters");
            return;
        }
        if (!role) {
            alert("Please select your role");
            return;
        }

        if (password.length < 8) {
            alert("Password must contain at least 8 characters");
            return;
        }

        try {
            const response = await axios.post(
                "http://localhost:8000/accounts/register_view/",
                {
                    username: username.trim(),
                    password: password,
                    email: email.trim(),
                    role: role
                }
            );

            alert("Registration successful! Waiting for admin approval.");
            navigate("/login");

        } catch (error) {
            console.log("Registration error:", error);
            console.log("Error response:", error.response?.data);

            if (error.response?.status === 400) {
                alert(error.response.data.error);
            } else {
                alert("Registration failed. Please try again.");
            }
        }
    };


  return (
    <div>
        <h1>RegisterPage</h1>
        <form onSubmit={handleRegister}>
            <div>
                <label>username</label>
                <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                />
            </div>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="">Select Role</option>
                <option value="manager">Manager</option>
                <option value="employee">Employee</option>
            </select>
            <div>
                <label>password</label>
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </div>
            <div>
                <label>email</label>
                <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
            </div>
            <button type="submit">Register</button>
        </form>
    </div>
  )
}

export default RegisterPage