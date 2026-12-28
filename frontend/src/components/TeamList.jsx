
import { useEffect, useState } from "react";
import axios from "axios";
import { Users, BriefcaseBusiness, ChevronDown, ChevronUp } from "lucide-react";
import api from "../api/axios";

function TeamList() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showAllEmployees, setShowAllEmployees] = useState(false);
  const [showAllManagers, setShowAllManagers] = useState(false);
  

  const fetchUsers = async () => {
    try {
      const response = await api.get(
        "/accounts/employee_manager_list_view/",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("access")}`,
          },
        }
      );

      setUsers(response.data.users);
    } catch (error) {
      setError(error.response?.data?.error || "Unable to load team members");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const managers = users.filter(user => user.role === "manager");
  const employees = users.filter(user => user.role === "employee");

  const renderMembers = (members, showAll, setShowAll) => {
    const visibleMembers = showAll ? members : members.slice(0, 4);

    return (
      <>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visibleMembers.map(user => (
            <div
              key={user.id}
              className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-[#DCE6DF] text-[#344E41] flex items-center justify-center text-lg font-bold">
                  {user.username.charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-800 truncate">
                    {user.username}
                  </h3>

                  <span className="text-xs text-[#52665A] capitalize">
                    {user.role}
                  </span>
                </div>
              </div>

              <p className="text-sm text-gray-500 truncate">
                {user.email}
              </p>
            </div>
          ))}
        </div>

        {members.length > 4 && (
          <div className="flex justify-center mt-6">
            <button
              onClick={() => setShowAll(!showAll)}
              className="flex items-center gap-2 text-sm font-semibold text-[#344E41] hover:text-[#526F5D] transition"
            >
              {showAll ? "Show Less" : "See More"}
              {showAll ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
          </div>
        )}

        {members.length === 0 && (
          <p className="text-gray-500 text-sm py-5">
            No members found.
          </p>
        )}
      </>
    );
  };

  if (loading) {
    return <p className="text-gray-500 p-5">Loading team members...</p>;
  }

  if (error) {
    return <p className="text-red-600 p-5">{error}</p>;
  }

  return (
    <div className="space-y-10">

      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#263B35]">
              Employees
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Our talented team members
            </p>
          </div>

          <div className="flex items-center gap-2 bg-[#E8EFE9] text-[#344E41] px-3 py-2 rounded-lg text-sm font-semibold">
            <Users size={17} />
            {employees.length}
          </div>
        </div>

        {renderMembers(employees, showAllEmployees, setShowAllEmployees)}
      </section>


      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#263B35]">
              Managers
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Meet our management team
            </p>
          </div>

          <div className="flex items-center gap-2 bg-[#E8EFE9] text-[#344E41] px-3 py-2 rounded-lg text-sm font-semibold">
            <BriefcaseBusiness size={17} />
            {managers.length}
          </div>
        </div>

        {renderMembers(managers, showAllManagers, setShowAllManagers)}
      </section>

    </div>
  );
}

export default TeamList;