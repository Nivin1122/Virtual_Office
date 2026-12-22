
import React, { useEffect, useState } from "react";
import axios from "axios";

function TeamList() {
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

    const managers = users.filter(user => user.role === "manager");
    const employees = users.filter(user => user.role === "employee");

    if (loading) return <p>Loading team members...</p>;

    if (error) return <p style={{ color: "red" }}>{error}</p>;

    return (
        <div>
            <h2>Our Team</h2>

            <h3>Managers ({managers.length})</h3>

            <table border="1" cellPadding="10">
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Email</th>
                        <th>Role</th>
                    </tr>
                </thead>
                <tbody>
                    {managers.map(user => (
                        <tr key={user.id}>
                            <td>{user.username}</td>
                            <td>{user.email}</td>
                            <td>{user.role}</td>
                        </tr>
                    ))}
                    {managers.length === 0 && (
                        <tr><td colSpan="3">No managers found</td></tr>
                    )}
                </tbody>
            </table>

            <h3>Employees ({employees.length})</h3>

            <table border="1" cellPadding="10">
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Email</th>
                        <th>Role</th>
                    </tr>
                </thead>
                <tbody>
                    {employees.map(user => (
                        <tr key={user.id}>
                            <td>{user.username}</td>
                            <td>{user.email}</td>
                            <td>{user.role}</td>
                        </tr>
                    ))}
                    {employees.length === 0 && (
                        <tr><td colSpan="3">No employees found</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default TeamList;