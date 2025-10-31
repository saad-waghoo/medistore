import { useEffect, useState } from "react";
import { Search, UserPlus, Trash2, Edit3, Filter } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSystemLogs } from "@/admin_context/SystemLogsContext";
import { Button } from "@/admin_components/ui/button";
import { Input } from "@/admin_components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/admin_components/ui/dialog";
import { Label } from "@/admin_components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/admin_components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/admin_components/ui/table";
import { Badge } from "@/admin_components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/admin_components/ui/card";

export default function ManageUsers() {
  const { addLog } = useSystemLogs();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [addUserDialogOpen, setAddUserDialogOpen] = useState(false);
  const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const [newUserForm, setNewUserForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "patient",
    age: "",
    gender: "",
    bloodType: "",
    address: "",
    emergencyContact: {
      primary: "",
      primaryRelationship: "Family",
    },
  });

  const [editUserForm, setEditUserForm] = useState({
    name: "",
    email: "",
    role: "",
    status: "",
  });

  const [users, setUsers] = useState([]);

  const generatePatientSlug = (name) =>
    name.toLowerCase().replace(/\s+/g, "-");

  const initializePatientData = (patientData) => {
    const slug = generatePatientSlug(patientData.name);

    const completePatientData = {
      name: patientData.name,
      age: parseInt(patientData.age) || Math.floor(Math.random() * 50) + 18,
      gender: patientData.gender || "Not specified",
      bloodType: patientData.bloodType || "Not specified",
      phone: patientData.phone || "Not specified",
      email: patientData.email,
      address: patientData.address || "Address not specified yet",
      lastVisit: "Not visited yet",
      nextAppointment: "No appointment scheduled",
      activeConditions: [],
      allergies: [],
      emergencyContact: {
        primary: patientData.emergencyContact?.primary || "Not specified",
        primaryRelationship:
          patientData.emergencyContact?.primaryRelationship || "Family",
        backup: "+91 " + Math.floor(Math.random() * 9000000000 + 1000000000),
      },
      medicalSummary: {
        patientSince: new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
        totalVisits: 0,
        lastUpdated: new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      },
      prescriptions: [],
      clinicalNotes: [],
    };

    const existingPatientData =
      JSON.parse(localStorage.getItem("patientData")) || {};
    existingPatientData[slug] = completePatientData;
    localStorage.setItem("patientData", JSON.stringify(existingPatientData));

    return slug;
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("users");
      if (saved) {
        const parsedUsers = JSON.parse(saved);
        setUsers(parsedUsers);

        const patientData =
          JSON.parse(localStorage.getItem("patientData")) || {};
        parsedUsers.forEach((user) => {
          if (user.role?.toLowerCase() === "patient") {
            const slug = generatePatientSlug(user.name);
            if (!patientData[slug]) initializePatientData(user);
          }
        });
      } else {
        setUsers([]);
        localStorage.setItem("users", JSON.stringify([]));
      }
    } catch (err) {
      console.error("Error loading users:", err);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("users", JSON.stringify(users));
  }, [users]);

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole =
      roleFilter === "all" ||
      user.role.toLowerCase() === roleFilter.toLowerCase();
    return matchesSearch && matchesRole;
  });

  const handleAddUser = () => {
    if (!newUserForm.name || !newUserForm.email) {
      alert("Please fill in at least name and email fields");
      return;
    }

    const nextId = users.length ? Math.max(...users.map((u) => u.id)) + 1 : 1;
    const newUser = {
      id: nextId,
      name: newUserForm.name.trim(),
      email: newUserForm.email.trim(),
      role:
        newUserForm.role.charAt(0).toUpperCase() +
        newUserForm.role.slice(1),
      status: "Active",
    };

    const updatedUsers = [...users, newUser].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    setUsers(updatedUsers);

    if (newUserForm.role.toLowerCase() === "patient") {
      initializePatientData(newUserForm);
    }

    addLog({
      action: "User Created",
      user: "Admin",
      role: "Admin",
      details: `Added new user: ${newUser.name}`,
      actionColor: "green",
    });

    setAddUserDialogOpen(false);
    setNewUserForm({
      name: "",
      email: "",
      phone: "",
      role: "patient",
      age: "",
      gender: "",
      bloodType: "",
      address: "",
      emergencyContact: {
        primary: "",
        primaryRelationship: "Family",
      },
    });
  };

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setEditUserForm({
      name: user.name,
      email: user.email,
      role: user.role.toLowerCase(),
      status: user.status,
    });
    setEditUserDialogOpen(true);
  };

  const handleSaveUser = () => {
    if (!selectedUser) return;

    const updatedUsers = users.map((u) =>
      u.id === selectedUser.id
        ? {
            ...u,
            name: editUserForm.name.trim(),
            email: editUserForm.email.trim(),
            role:
              editUserForm.role.charAt(0).toUpperCase() +
              editUserForm.role.slice(1),
            status: editUserForm.status,
          }
        : u
    );

    setUsers(updatedUsers.sort((a, b) => a.name.localeCompare(b.name)));

    addLog({
      action: "User Updated",
      user: "Admin",
      role: "Admin",
      details: `Updated user info for ${selectedUser.name}`,
      actionColor: "blue",
    });

    setEditUserDialogOpen(false);
    setSelectedUser(null);
  };

  const handleDeleteUser = (user) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteUser = () => {
    if (!selectedUser) return;

    const updatedUsers = users
      .filter((u) => u.id !== selectedUser.id)
      .sort((a, b) => a.name.localeCompare(b.name));
    setUsers(updatedUsers);

    addLog({
      action: "User Deleted",
      user: "Admin",
      role: "Admin",
      details: `Deleted user: ${selectedUser.name}`,
      actionColor: "red",
    });

    setDeleteDialogOpen(false);
    setSelectedUser(null);
  };

  const getRoleColor = (role) => {
    switch (role.toLowerCase()) {
      case "admin":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "doctor":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "pharmacist":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "patient":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const handleUserNameClick = (user) => {
    if (user.role.toLowerCase() === "patient") {
      const patientSlug = generatePatientSlug(user.name);
      navigate(`/admin/patient/${patientSlug}`);
    }
  };

  // ✅ No DashboardLayout wrapper — this renders inside your dashboard
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="text-center lg:text-left">
          <h1 className="text-4xl font-bold text-foreground mb-2 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Manage Users
          </h1>
          <p className="text-lg text-muted-foreground">
            View and manage all system users and their permissions
          </p>
        </div>
        <Button
          onClick={() => setAddUserDialogOpen(true)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:shadow-xl transition-all duration-300 px-6 py-2 h-auto"
        >
          <UserPlus className="mr-2 h-5 w-5" />
          <span className="text-base font-semibold">Add New User</span>
        </Button>
      </div>

      {/* Filters + Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Filter className="h-4 w-4" /> Filter & Search
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col md:flex-row gap-4 items-center">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="doctor">Doctor</SelectItem>
              <SelectItem value="pharmacist">Pharmacist</SelectItem>
              <SelectItem value="patient">Patient</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>User List</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredUsers.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <span
                        onClick={() => handleUserNameClick(user)}
                        className={`cursor-pointer hover:text-primary font-medium`}
                      >
                        {user.name}
                      </span>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Badge
                        className={`${getRoleColor(
                          user.role
                        )} border font-medium px-3 py-1`}
                      >
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          user.status === "Active" ? "secondary" : "outline"
                        }
                      >
                        {user.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="flex gap-2">
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => handleEditUser(user)}
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => handleDeleteUser(user)}
                        className="text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-6">
              No users found.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Add User Dialog */}
      <Dialog open={addUserDialogOpen} onOpenChange={setAddUserDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
            <DialogDescription>
              Fill in the details below to create a new user.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Label>Name</Label>
            <Input
              value={newUserForm.name}
              onChange={(e) =>
                setNewUserForm({ ...newUserForm, name: e.target.value })
              }
              placeholder="Enter full name"
            />
            <Label>Email</Label>
            <Input
              value={newUserForm.email}
              onChange={(e) =>
                setNewUserForm({ ...newUserForm, email: e.target.value })
              }
              placeholder="Enter email"
            />
            <Label>Role</Label>
            <Select
              value={newUserForm.role}
              onValueChange={(val) =>
                setNewUserForm({ ...newUserForm, role: val })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="doctor">Doctor</SelectItem>
                <SelectItem value="pharmacist">Pharmacist</SelectItem>
                <SelectItem value="patient">Patient</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button onClick={handleAddUser}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={editUserDialogOpen} onOpenChange={setEditUserDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Label>Name</Label>
            <Input
              value={editUserForm.name}
              onChange={(e) =>
                setEditUserForm({ ...editUserForm, name: e.target.value })
              }
            />
            <Label>Email</Label>
            <Input
              value={editUserForm.email}
              onChange={(e) =>
                setEditUserForm({ ...editUserForm, email: e.target.value })
              }
            />
            <Label>Role</Label>
            <Select
              value={editUserForm.role}
              onValueChange={(val) =>
                setEditUserForm({ ...editUserForm, role: val })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="doctor">Doctor</SelectItem>
                <SelectItem value="pharmacist">Pharmacist</SelectItem>
                <SelectItem value="patient">Patient</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button onClick={handleSaveUser}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>{selectedUser?.name}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteUser}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
