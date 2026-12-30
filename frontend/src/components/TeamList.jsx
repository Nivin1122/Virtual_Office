import { useEffect, useState } from "react";
import {
  Users,
  BriefcaseBusiness,
  ChevronDown,
  ChevronUp,
  Mail,
  MessageCircle,
  Video,
} from "lucide-react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";
import { useCall } from "../context/CallContext";



function TeamList() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showAllEmployees, setShowAllEmployees] = useState(false);
  const [showAllManagers, setShowAllManagers] = useState(false);

  const { startCall } = useCall();

  const navigate = useNavigate();


  const fetchUsers = async () => {
    try {
      const response = await api.get(
        "/accounts/employee_manager_list_view/"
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


  const handleChat = (user) => {
    console.log("Selected user:", user);
    console.log("Selected user ID:", user.user_id);
    navigate(`/chat/${user.user_id}`);
  };

  const handleVideoCall = async (user) => {
    await startCall(user);
  };

  const renderMembers = (members, showAll, setShowAll) => {
    const visibleMembers = showAll ? members : members.slice(0, 4);

    return (
      <>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visibleMembers.map(user => {
            const fullName =
              `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
              user.username;

            return (
              <div
                key={user.id}
                className="group relative overflow-hidden rounded-2xl border border-[#DCE5DF] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                
                <div className="h-2 bg-gradient-to-r from-[#344E41] via-[#668773] to-[#A8BDAE]" />

                <div className="p-5">
                 
                  <div className="flex flex-col items-center text-center">
                    {user.profile_image ? (
                      <img
                        src={user.profile_image}
                        alt={fullName}
                        className="h-20 w-20 rounded-full border-4 border-[#E8EFE9] object-cover shadow-sm"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#E8EFE9] bg-[#DCE6DF] text-2xl font-bold text-[#344E41]">
                        {fullName.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <h3 className="mt-4 text-base font-bold text-[#263B35]">
                      {fullName}
                    </h3>

                    <p className="mt-1 text-xs text-gray-400">
                      @{user.username}
                    </p>

                    <span className="mt-3 rounded-full bg-[#E8EFE9] px-4 py-1.5 text-xs font-semibold capitalize text-[#344E41]">
                      {user.role}
                    </span>
                  </div>

                 
                  <div className="mt-5 min-h-[85px] space-y-3 border-t border-gray-100 pt-4">
                    <p className="text-center text-sm font-semibold text-gray-700">
                      {user.designation || "Team Member"}
                    </p>

                    <p className="text-center text-xs text-gray-500">
                      {user.department || "No department"}
                    </p>

                    <div className="flex min-w-0 items-center justify-center gap-2 text-gray-500">
                      <Mail size={14} className="shrink-0" />
                      <span className="truncate text-xs">
                        {user.email}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <button
                        onClick={() => handleChat(user)}
                        className="flex items-center justify-center gap-2 rounded-lg bg-[#344E41] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#263B35]">
                        <MessageCircle size={15} />
                        Chat
                    </button>


                    <button
                      onClick={() => handleVideoCall(user)}
                      className="flex items-center justify-center gap-2 rounded-lg border border-[#B9CCBE] bg-[#E8EFE9] px-2 py-2.5 text-xs font-semibold text-[#344E41] transition hover:bg-[#DCE6DF]">
                      <Video size={15} />
                      Video Call
                    </button>

                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {members.length > 4 && (
          <div className="mt-6 flex justify-center">
            <button
              onClick={() => setShowAll(!showAll)}
              className="flex items-center gap-2 rounded-lg border border-[#DCE5DF] px-5 py-2 text-sm font-semibold text-[#344E41] transition hover:bg-[#E8EFE9]"
            >
              {showAll ? "Show Less" : "See More"}
              {showAll ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </button>
          </div>
        )}

        {members.length === 0 && (
          <p className="rounded-xl border border-dashed border-gray-300 py-8 text-center text-sm text-gray-500">
            No members found.
          </p>
        )}
      </>
    );
  };

  if (loading) {
    return <p className="p-5 text-gray-500">Loading team members...</p>;
  }

  if (error) {
    return <p className="p-5 text-red-600">{error}</p>;
  }

  return (
    <div className="space-y-10">
    
      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#263B35]">Employees</h2>
            <p className="mt-1 text-sm text-gray-500">
              Meet our talented team members
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-[#E8EFE9] px-3 py-2 text-sm font-semibold text-[#344E41]">
            <Users size={17} />
            {employees.length}
          </div>
        </div>

        {renderMembers(employees, showAllEmployees, setShowAllEmployees)}
      </section>

    
      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#263B35]">Managers</h2>
            <p className="mt-1 text-sm text-gray-500">
              Meet our management team
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-[#E8EFE9] px-3 py-2 text-sm font-semibold text-[#344E41]">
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