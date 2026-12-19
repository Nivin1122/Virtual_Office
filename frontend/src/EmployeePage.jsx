import React from 'react';
import { useNavigate } from "react-router-dom";
import axios from "axios";



function EmployeePage() {
    const navigate = useNavigate();

    const handleLogout = async () => {

        try {
            const response = await axios.post(
                "http://localhost:8000/accounts/logout_view/",
                {
                    refresh: localStorage.getItem("refresh")
                },
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("access")}`
                    }
                }
            );

            alert("Logout successful!");

        } catch (error) {
            console.log("Logout error:", error.response?.data);

        } finally {
            localStorage.removeItem("access");
            localStorage.removeItem("refresh");
            localStorage.removeItem("username");

            navigate("/login", { replace: true });
        }
    };

    return (
        <div>
            <h1>Employee Dashboard</h1>
            <h2>Welcome, {localStorage.getItem("username")}!</h2>
            <button onClick={handleLogout}>
                Logout
            </button>

        </div>
    );
}

export default EmployeePage;