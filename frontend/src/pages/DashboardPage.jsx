
import React from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useEffect, useState } from "react";
import TeamList from "../components/TeamList";


function DashboardPage() {
    const navigate = useNavigate();

    const username = localStorage.getItem("username");
    const role = localStorage.getItem("role");

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchUsers = async () => {
    try {
        const response = await axios.get(
            "http://localhost:8000/accounts/employee_manager_list_view/",
            {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("access")}`
                }
            }
        );

        setUsers(response.data.users);
            } catch (error) {
                setError(error.response?.data?.error || "Unable to load users");
            } finally {
                setLoading(false);
            }
        };

        useEffect(() => {
            fetchUsers();
    }, []);


    const handleLogout = async () => {
        try {
            await axios.post(
                "http://localhost:8000/accounts/logout_view/",
                { refresh: localStorage.getItem("refresh") },
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("access")}`
                    }
                }
            );

            alert("Logout successful!");

        } catch (error) {
            console.log("Logout error:", error.response?.data || error);

        } finally {
            localStorage.removeItem("access");
            localStorage.removeItem("refresh");
            localStorage.removeItem("username");
            localStorage.removeItem("role");

            navigate("/login", { replace: true });
        }
    };

    if (role !== "manager" && role !== "employee") {
        return <h2>Access denied</h2>;
    }

    return (
        <div>
            <h1>{role === "manager" ? "Manager Dashboard" : "Employee Dashboard"}</h1>

            <h2>Welcome, {username}!</h2>

            <p>Role: {role}</p>

            <section>
                <h2>My Dashboard</h2>

                <button>My Profile</button>
                <button>My Tasks</button>
                <button>Notifications</button>
                <button>Activity History</button>
            </section>

            {role === "manager" && (
                <section>
                    <h2>Manager Features</h2>

                    <button>Team Overview</button>
                    <button>Assign Tasks</button>
                    <button>Monitor Employee Progress</button>
                    <button>Team Reports</button>
                </section>
            )}

            {role === "employee" && (
                <section>
                    <h2>Employee Features</h2>

                    <button>View Assigned Tasks</button>
                    <button>Submit Completed Work</button>
                    <button>My Performance</button>
                    <button>Request Support</button>
                </section>
            )}

            <TeamList />

            <button onClick={handleLogout}>
                Logout
            </button>
        </div>
    );
}

export default DashboardPage;
