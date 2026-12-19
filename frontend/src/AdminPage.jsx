
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function AdminPage() {

    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    const token = localStorage.getItem("access");

    const fetchUsers = async () => {

        try {
            const response = await axios.get(
                "http://localhost:8000/accounts/admin_users_view/",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setUsers(response.data);

        } catch (error) {
            console.log("Error fetching users:", error.response?.data);

            if (error.response?.status === 401 || error.response?.status === 403) {
                alert("You are not authorized to access this page.");
                navigate("/login");
            }

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleApproval = async (userId, isApproved) => {

        try {
            await axios.post(
                `http://localhost:8000/accounts/approve_user_view/${userId}/`,
                {
                    is_approved: isApproved
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert(isApproved ? "User approved successfully!" : "User rejected successfully!");

            fetchUsers();

        } catch (error) {
            alert(error.response?.data?.error || "Unable to update user status");
            console.log("Approval error:", error);
        }
    };

    const handleLogout = () => {

        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        localStorage.removeItem("username");
        localStorage.removeItem("role");

        navigate("/login", { replace: true });
    };

    if (loading) {
        return <h2>Loading users...</h2>;
    }

    return (
        <div style={{ padding: "30px" }}>

            <h1>Admin Dashboard</h1>

            <h2>Welcome, {localStorage.getItem("username")}!</h2>

            <button onClick={handleLogout}>
                Logout
            </button>

            <h2>Registered Users</h2>

            <table border="1" cellPadding="10" cellSpacing="0">

                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>

                    {users.length === 0 ? (
                        <tr>
                            <td colSpan="5">No registered users found</td>
                        </tr>
                    ) : (

                        users.map((user) => (

                            <tr key={user.id}>

                                <td>{user.username}</td>

                                <td>{user.email}</td>

                                <td>{user.role}</td>

                                <td>
                                    {user.is_approved ? "Approved" : "Pending"}
                                </td>

                                <td>

                                    {!user.is_approved ? (
                                        <button onClick={() => handleApproval(user.id, true)}>
                                            Approve
                                        </button>
                                    ) : (
                                        <button onClick={() => handleApproval(user.id, false)}>
                                            Revoke Approval
                                        </button>
                                    )}

                                </td>

                            </tr>

                        ))

                    )}

                </tbody>

            </table>

        </div>
    );
}

export default AdminPage;
