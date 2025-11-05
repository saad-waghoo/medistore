import { useState, useEffect } from 'react';
import { getUsers, createUser, updateUser, deleteUser } from '../lib/api';

export function useUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async (filters = {}) => {
    try {
      setLoading(true);
      const response = await getUsers(filters);
      setUsers(response.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addUser = async (userData) => {
    try {
      const response = await createUser(userData);
      await fetchUsers(); // Refresh the list
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const updateUserData = async (id, userData) => {
    try {
      const response = await updateUser(id, userData);
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user._id === id ? response.data : user
        )
      );
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const removeUser = async (id) => {
    try {
      await deleteUser(id);
      setUsers(prevUsers => prevUsers.filter(user => user._id !== id));
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return {
    users,
    loading,
    error,
    fetchUsers,
    createUser: addUser,
    updateUser: updateUserData,
    deleteUser: removeUser
  };
}