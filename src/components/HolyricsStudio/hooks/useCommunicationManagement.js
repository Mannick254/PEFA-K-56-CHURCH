import { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

const COMMUNICATIONS_STORAGE_KEY = 'holyrics_communications';

const useCommunicationManagement = () => {
  const [communications, setCommunications] = useState([]);

  useEffect(() => {
    try {
      const storedCommunications = localStorage.getItem(COMMUNICATIONS_STORAGE_KEY);
      if (storedCommunications) {
        setCommunications(JSON.parse(storedCommunications));
      }
    } catch (error) {
      console.error('Failed to load communications from localStorage:', error);
    }
  }, []);

  const persistCommunications = useCallback((updatedCommunications) => {
    setCommunications(updatedCommunications);
    try {
      localStorage.setItem(COMMUNICATIONS_STORAGE_KEY, JSON.stringify(updatedCommunications));
    } catch (error) {
      console.error('Failed to save communications to localStorage:', error);
    }
  }, []);

  const addCommunication = useCallback((communication) => {
    const newCommunication = { ...communication, id: uuidv4(), createdAt: new Date().toISOString() };
    const updatedCommunications = [...communications, newCommunication];
    persistCommunications(updatedCommunications);
    return newCommunication;
  }, [communications, persistCommunications]);

  const updateCommunication = useCallback((communicationId, updates) => {
    const updatedCommunications = communications.map(comm =>
      comm.id === communicationId ? { ...comm, ...updates } : comm
    );
    persistCommunications(updatedCommunications);
  }, [communications, persistCommunications]);

  const deleteCommunication = useCallback((communicationId) => {
    const updatedCommunications = communications.filter(comm => comm.id !== communicationId);
    persistCommunications(updatedCommunications);
  }, [communications, persistCommunications]);

  return {
    communications,
    addCommunication,
    updateCommunication,
    deleteCommunication,
  };
};

export default useCommunicationManagement;
