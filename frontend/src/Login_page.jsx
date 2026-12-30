
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import api from "./api/axios";


function LoginPage() {
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");


    const handleLogin = async (e) => {
        e.preventDefault();

        const cleanUsername = username.trim();

        if (!cleanUsername || !password) {
            alert("Please enter username and password");
            return;
        }
        if (cleanUsername.length < 3) {
            alert("Username must contain at least 3 characters");
            return;
        }
        if (password.length < 8) {
            alert("Password must contain at least 8 characters");
            return;
        }

        try {
            const response = await api.post("/accounts/login_view/", {
                username: cleanUsername,
                password
            });

            localStorage.setItem("access", response.data.access);
            localStorage.setItem("refresh", response.data.refresh);
            localStorage.setItem("username", cleanUsername);
            localStorage.setItem("role", response.data.role);

            window.dispatchEvent(new Event("auth-changed"));

            alert("Login successful!");

            if (response.data.role === "manager") {
                navigate("/manager");
            } else if (response.data.role === "employee") {
                navigate("/employee");
            } else if (response.data.role === "admin") {
                navigate("/admin-dashboard");
            } else {
                console.log("Unknown role:", response.data.role);
            }

        } catch (error) {
            alert(
                error.response?.data?.error ||
                "Server error. Please try again later."
            );
            console.log("Login error:", error);
        }
    };

    const inputStyle = "w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600";

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-8">
            <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-md">

                <div className="text-center mb-7">
                    <h1 className="text-2xl font-bold text-gray-800">
                        Welcome Back
                    </h1>
                    <p className="text-sm text-gray-500 mt-2">
                        Login to access your workspace
                    </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-5">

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
                        Login
                    </button>

                </form>

                <p className="text-center text-sm text-gray-600 mt-6">
                    Don't have an account?{" "}
                    <button
                        onClick={() => navigate("/register")}
                        className="text-blue-600 font-semibold hover:text-blue-700"
                    >
                        Register
                    </button>
                </p>

            </div>
        </div>
    );
}

export default LoginPage;