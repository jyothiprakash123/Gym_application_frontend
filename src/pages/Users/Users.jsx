import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import "../Gyms/Gyms.css";
import { Search } from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import CreateUser from "./CreateUser";
import EditUser from "./EditUser";

const Users = () => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState(null);
  const [editId, setEditId] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".action-menu-container")) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchRoles();
    fetchGymsAndBranches();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get("/users/manage");
      setUsers(response.data.data.users);
    } catch (error) {
      console.error("Failed to fetch users", error);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await api.get("/users/roles");
      setRoles(response.data.data.roles);
    } catch (error) {
      console.error("Failed to fetch roles", error);
    }
  };

  const fetchGymsAndBranches = async () => {
    try {
      if (userRole === "system-admin" || userRole === "super-admin") {
        const gymRes = await api.get("/gyms").catch(() => null);
        if (gymRes && gymRes.data.data) {
          setGyms(gymRes.data.data.gyms || gymRes.data.data);
        }
      }
      if (userRole === "system-admin" || userRole === "super-admin" || userRole === "admin") {
        const branchRes = await api.get("/branches").catch(() => null);
        if (branchRes && branchRes.data.data) {
          setBranches(branchRes.data.data.branches || branchRes.data.data);
        }
      }
    } catch (error) {
      console.error("Failed to fetch gyms/branches", error);
    }
  };



  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await api.delete(`/users/manage/${id}`);
      fetchUsers();
    } catch (error) {
      console.error("Delete failed", error);
      alert("Failed to delete user");
    }
  };

  const openCreateModal = () => {
    setIsCreateOpen(true);
  };

  const openEditModal = (u) => {
    setUserToEdit(u);
  };

  return (
    <div className="gyms-page">
      <div className="gyms-header-container">
        <div className="gyms-title-area">
          <h1>Manage Users</h1>
          <div className="subtitle-wrapper">
            <p>System Administration - Create and manage users directly</p>
            <span className="gyms-count-badge">{users.length}</span>
          </div>
        </div>
        <div className="gyms-actions-area">
          <div className="search-bar">
            <span className="search-icon"><Search size={16} /></span>
            <input type="text" placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button className="create-gym-button" onClick={openCreateModal}>
            <span>+</span> New User
          </button>
        </div>
      </div>

      <div className="gyms-card">
        <div className="table-wrapper">
          <table className="gyms-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                {userRole === "system-admin" && <th>Gym</th>}
                {(userRole === "system-admin" || userRole === "super-admin") && (
                  <th>Branch</th>
                )}
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, index) => (
                <tr key={u.id}>
                  <td>{index + 1}</td>
                  <td><button className="gym-name-link" onClick={() => openEditModal(u)}>{u.full_name}</button></td>
                  <td>{u.email}</td>
                  <td>{u.phone || "-"}</td>
                  <td><span className="status-badge" style={{background: '#EBECF0', color: '#42526E'}}>{u.role_name}</span></td>
                  {userRole === "system-admin" && (
                    <td>{gyms.find(g => g.id === u.gym_id)?.name || "-"}</td>
                  )}
                  {(userRole === "system-admin" || userRole === "super-admin") && (
                    <td>{branches.find(b => b.id === u.branch_id)?.name || "-"}</td>
                  )}
                  <td>
                    <span className={`status-badge ${u.is_active ? "active" : "inactive"}`}>
                      {u.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div className="action-menu-container">
                      <button className="action-menu-button" onClick={() => setActiveDropdownId(activeDropdownId === u.id ? null : u.id)}>⋮</button>
                      {activeDropdownId === u.id && (
                        <div className="action-dropdown-menu">
                          <button className="dropdown-item" onClick={() => { openEditModal(u); setActiveDropdownId(null); }}>Edit</button>
                          <button className="dropdown-item delete" onClick={() => { handleDelete(u.id); setActiveDropdownId(null); }}>Delete</button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <CreateUser
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => fetchUsers()}
      />

      <EditUser
        isOpen={!!userToEdit}
        userToEdit={userToEdit}
        onClose={() => setUserToEdit(null)}
        onSuccess={() => fetchUsers()}
      />
    </div>
  );
};

export default Users;
