
import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import api from "./api/axios";


function RegisterPage() {
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [email, setEmail] = useState("");
    const [role, setRole] = useState("");

    const handleRegister = async (e) => {
        e.preventDefault();

        if (!username.trim() || !password || !email.trim() || !role) {
            alert("All fields are required");
            return;
        }
        if (username.trim().length < 3) {
            alert("Username must contain at least 3 characters");
            return;
        }
        if (password.length < 8) {
            alert("Password must contain at least 8 characters");
            return;
        }

        try {
            await api.post("/accounts/register_view/", {
                username: username.trim(),
                password,
                email: email.trim(),
                role
            });

            alert("Registration successful! Waiting for admin approval.");
            navigate("/login");
        } catch (error) {
            console.log("Registration error:", error.response?.data);
            alert(error.response?.data?.error || "Registration failed. Please try again.");
        }
    };

    const inputStyle = "w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600";

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-8">
            <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-md">

                <div className="text-center mb-7">
                    <h1 className="text-2xl font-bold text-gray-800">Create Account</h1>
                    <p className="text-sm text-gray-500 mt-2">
                        Register to access your workspace
                    </p>
                </div>

                <form onSubmit={handleRegister} className="space-y-5">

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Username
                        </label>
                        <input
                            type="text"
                            placeholder="Enter username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className={inputStyle}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Email Address
                        </label>
                        <input
                            type="email"
                            placeholder="Enter email address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={inputStyle}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Role
                        </label>
                        <select
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            className={inputStyle}
                        >
                            <option value="">Select your role</option>
                            <option value="manager">Manager</option>
                            <option value="employee">Employee</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Password
                        </label>
                        <input
                            type="password"
                            placeholder="Enter password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={inputStyle}
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700"
                    >
                        Create Account
                    </button>

                </form>

                <p className="text-center text-sm text-gray-600 mt-6">
                    Already have an account?{" "}
                    <button
                        onClick={() => navigate("/login")}
                        className="text-blue-600 font-semibold hover:text-blue-700"
                    >
                        Login
                    </button>
                </p>

            </div>
        </div>
    );
}

export default RegisterPage;