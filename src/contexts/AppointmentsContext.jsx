// ============================================
// 📁 src/contexts/AppointmentsContext.jsx
// Context centralizado para appointments
// Sincroniza estado entre todas as views
// ============================================

import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { db, auth } from "../services/firebase/config";
import { subscribeToAppointments, createAppointment, deleteAppointment } from "../services/firebase/appointments.service";
import { sortAppointments } from "../utils/filters/appointmentFilters";
import { getLockedAppointmentIds, canChangeAppointmentStatus } from "../utils/appointments/lockedAppointments";
import { logError, logWarning } from "../utils/logger/logger";

// Valor padrão do context
const defaultValue = {
  // Estado
  appointments: [],
  loading: true,
  error: null,
  lockedAppointments: new Set(),

  // Ações
  updateAppointmentStatus: async () => ({ success: false }),
  addAppointment: async () => ({ success: false }),
  removeAppointment: async () => ({ success: false }),
  refreshAppointments: () => {},

  // Helpers
  getAppointmentById: () => null,
  getAppointmentsByDate: () => [],
  isAppointmentLocked: () => false,
};

// Criar context
export const AppointmentsContext = createContext(defaultValue);

/**
 * Hook para consumir o AppointmentsContext
 * @throws {Error} Se usado fora do AppointmentsProvider
 */
export function useAppointments() {
  const context = useContext(AppointmentsContext);
  if (context === defaultValue) {
    throw new Error("useAppointments deve ser usado dentro de AppointmentsProvider");
  }
  return context;
}

/**
 * Provider de Appointments
 * Gerencia estado global de appointments com real-time updates
 */
export function AppointmentsProvider({ children }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lockedAppointments, setLockedAppointments] = useState(new Set());
  const unsubscribeRef = useRef(null);

  // Identificar appointments bloqueados
  const identifyLockedAppointments = useCallback((appointmentsList) => {
    setLockedAppointments(getLockedAppointmentIds(appointmentsList));
  }, []);

  // Subscrever para updates em tempo real quando o usuário estiver autenticado
  useEffect(() => {
    // Escutar mudanças de autenticação
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      // Limpar subscription anterior
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }

      if (!user) {
        setAppointments([]);
        setLockedAppointments(new Set());
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      // Subscrever para appointments do usuário
      unsubscribeRef.current = subscribeToAppointments(user.uid, (result) => {
        if (result.success) {
          const sorted = sortAppointments(result.data || []);
          setAppointments(sorted);
          identifyLockedAppointments(sorted);
          setError(null);
        } else {
          setError(result.error);
          logError("AppointmentsContext: Erro ao carregar appointments", result.error);
        }
        setLoading(false);
      });
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [identifyLockedAppointments]);

  // Atualizar status de um appointment
  const updateAppointmentStatus = useCallback(async (appointmentId, newStatus) => {
    // Verificar se está bloqueado
    if (lockedAppointments.has(appointmentId)) {
      logWarning("Este agendamento não pode ter o status alterado pois o horário já foi reagendado");
      return {
        success: false,
        error: "Horário já foi reagendado. Status não pode ser alterado."
      };
    }

    // Validar mudança de status
    const statusCheck = canChangeAppointmentStatus(appointments, appointmentId, newStatus);
    if (!statusCheck.allowed) {
      logWarning(statusCheck.error);
      return {
        success: false,
        error: statusCheck.error
      };
    }

    try {
      // Atualizar no Firebase (onSnapshot vai atualizar o estado local automaticamente)
      await updateDoc(doc(db, "appointments", appointmentId), { status: newStatus });
      return { success: true };
    } catch (err) {
      logError("AppointmentsContext: Erro ao atualizar status", err);
      return { success: false, error: err.message };
    }
  }, [appointments, lockedAppointments]);

  // Adicionar appointment
  const addAppointment = useCallback(async (appointmentData) => {
    try {
      const result = await createAppointment(appointmentData);
      // onSnapshot vai atualizar o estado local automaticamente
      return result;
    } catch (err) {
      logError("AppointmentsContext: Erro ao criar appointment", err);
      return { success: false, error: err.message };
    }
  }, []);

  // Remover appointment
  const removeAppointment = useCallback(async (appointmentId) => {
    // Verificar se está bloqueado
    if (lockedAppointments.has(appointmentId)) {
      return {
        success: false,
        error: "Não é possível excluir uma consulta bloqueada"
      };
    }

    try {
      const result = await deleteAppointment(appointmentId);
      // onSnapshot vai atualizar o estado local automaticamente
      return result;
    } catch (err) {
      logError("AppointmentsContext: Erro ao remover appointment", err);
      return { success: false, error: err.message };
    }
  }, [lockedAppointments]);

  // Forçar refresh manual (para casos específicos)
  const refreshAppointments = useCallback(() => {
    // Com onSnapshot, não precisa fazer nada - os dados já estão em tempo real
    // Esta função existe para compatibilidade com código existente
  }, []);

  // Helpers
  const getAppointmentById = useCallback((id) => {
    return appointments.find(a => a.id === id) || null;
  }, [appointments]);

  const getAppointmentsByDate = useCallback((date) => {
    return appointments.filter(a => a.date === date);
  }, [appointments]);

  const isAppointmentLocked = useCallback((appointmentId) => {
    return lockedAppointments.has(appointmentId);
  }, [lockedAppointments]);

  // Valor do context
  const value = useMemo(() => ({
    // Estado
    appointments,
    loading,
    error,
    lockedAppointments,

    // Ações
    updateAppointmentStatus,
    addAppointment,
    removeAppointment,
    refreshAppointments,

    // Helpers
    getAppointmentById,
    getAppointmentsByDate,
    isAppointmentLocked,
  }), [
    appointments,
    loading,
    error,
    lockedAppointments,
    updateAppointmentStatus,
    addAppointment,
    removeAppointment,
    refreshAppointments,
    getAppointmentById,
    getAppointmentsByDate,
    isAppointmentLocked,
  ]);

  return (
    <AppointmentsContext.Provider value={value}>
      {children}
    </AppointmentsContext.Provider>
  );
}
