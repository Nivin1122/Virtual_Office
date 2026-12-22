import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";



function LoginPage() {
    
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const root_path = "http://localhost:8000/accounts/login_view/";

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
            const response = await axios.post(root_path, {
                username: cleanUsername,
                password: password
            });

            localStorage.setItem("access", response.data.access);
            localStorage.setItem("refresh", response.data.refresh);
            localStorage.setItem("username", username);
            localStorage.setItem("role", response.data.role);

            alert("Login successful!");

            if (response.data.role === "manager") {
                navigate("/manager");
            }
            else if (response.data.role === "employee") {
                navigate("/employee");
            } 
            else if (response.data.role === "admin") {
                navigate("/admin-dashboard");
            }
            else {
                console.log("Unknown role:", response.data.role);
            }

        } catch (error) {
            if (error.response) {
                alert(error.response.data.error || "Login failed");
            } else {
                alert("Server error. Please try again later.");
            }

            console.log("Login error:", error);
        }
    };


    return (
        <div>
            <h2>Login</h2>
            <form onSubmit={handleLogin}>
                <div>
                    <label>username</label>
                    <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} />
                </div>
                <div>
                    <label>password</label>
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                
                <button type="submit">Login</button>
            </form>
                
        </div>
    )
}

export default LoginPage;