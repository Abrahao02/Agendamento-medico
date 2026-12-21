// src/hooks/useAllAppointments.js
// Refatorado para usar AppointmentsContext
import { useState, useMemo, useCallback } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../services/firebase/config";
import { useAppointments } from "../../contexts/AppointmentsContext";
import { filterAppointments } from "../../utils/filters/appointmentFilters";
import { groupAppointmentsByPatient } from "../../utils/filters/patientGrouping";
import { generateYearRange } from "../../utils/helpers/yearHelpers";
import { subscribeToPatients } from "../../services/firebase/patients.service";
import { canChangeAppointmentStatus } from "../../utils/appointments/lockedAppointments";
import { logError, logWarning } from "../../utils/logger/logger";
import { useToast } from "../../components/common/Toast";
import { useEffect } from "react";

export default function useAllAppointments(user) {
  const toast = useToast();
  const today = new Date();
  const currentYear = today.getFullYear();

  // Usar appointments do Context (real-time updates)
  const {
    appointments: contextAppointments,
    loading: contextLoading,
    lockedAppointments,
    isAppointmentLocked,
    refreshAppointments,
  } = useAppointments();

  // STATE - Mantém estado local para filtros e UI
  const [patientsMap, setPatientsMap] = useState({});
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(null); // null = "Todos" (todos os meses)
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [expandedPatients, setExpandedPatients] = useState(new Set());
  const [changedIds, setChangedIds] = useState(new Set());
  const [saving, setSaving] = useState(false);

  // Estado local para mudanças pendentes (antes de salvar)
  const [pendingChanges, setPendingChanges] = useState({});

  // Combinar appointments do context com mudanças pendentes locais
  const appointments = useMemo(() => {
    return contextAppointments.map(app => {
      if (pendingChanges[app.id]) {
        return { ...app, status: pendingChanges[app.id] };
      }
      return app;
    });
  }, [contextAppointments, pendingChanges]);

  // Subscribe to patients for name resolution
  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToPatients(user.uid, (patientsResult) => {
      if (patientsResult.success) {
        const map = {};
        patientsResult.data.forEach((patient) => {
          const displayName = patient.referenceName?.trim() || patient.name;
          map[patient.whatsapp] = displayName;
        });
        setPatientsMap(map);
      }
    });

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [user]);

  // FILTRO PRINCIPAL
  const filteredAppointments = useMemo(() => {
    return filterAppointments(appointments, {
      statusFilter,
      searchTerm,
      startDate,
      endDate,
      selectedMonth,
      selectedYear,
    });
  }, [appointments, statusFilter, searchTerm, startDate, endDate, selectedMonth, selectedYear]);

  const patientsData = useMemo(() => {
    const grouped = groupAppointmentsByPatient(filteredAppointments);

    return grouped.map((patient) => {
      const updatedName = patientsMap[patient.whatsapp];
      if (updatedName) {
        return {
          ...patient,
          name: updatedName,
        };
      }
      return patient;
    });
  }, [filteredAppointments, patientsMap]);

  // AÇÕES
  const togglePatient = useCallback((patient) => {
    setExpandedPatients((prev) => {
      const newSet = new Set(prev);
      newSet.has(patient) ? newSet.delete(patient) : newSet.add(patient);
      return newSet;
    });
  }, []);

  const toggleAll = useCallback(
    (expand) => {
      if (expand) {
        setExpandedPatients(new Set(patientsData.map((p) => p.name)));
      } else {
        setExpandedPatients(new Set());
      }
    },
    [patientsData]
  );

  const handleStatusChange = useCallback((id, newStatus) => {
    // Bloqueia se o appointment está travado
    if (lockedAppointments.has(id)) {
      logWarning("Este agendamento não pode ter o status alterado pois o horário já foi reagendado");
      toast.info("Este horário já foi reagendado. O status não pode ser alterado.");
      return;
    }

    const statusCheck = canChangeAppointmentStatus(appointments, id, newStatus);
    if (!statusCheck.allowed) {
      logWarning(statusCheck.error);
      toast.error(statusCheck.error);
      return;
    }

    // Armazenar mudança pendente localmente
    setPendingChanges((prev) => ({
      ...prev,
      [id]: newStatus,
    }));

    setChangedIds((prev) => new Set([...prev, id]));
  }, [appointments, lockedAppointments, toast]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Salvar todas as mudanças pendentes no Firebase
      const updates = Object.entries(pendingChanges).map(([id, status]) =>
        updateDoc(doc(db, "appointments", id), { status })
      );

      await Promise.all(updates);

      // Limpar mudanças pendentes (o context vai atualizar via onSnapshot)
      setPendingChanges({});
      setChangedIds(new Set());
      toast.success("Alterações salvas com sucesso!");
    } catch (err) {
      logError("Erro ao atualizar status:", err);
      toast.error("Erro ao salvar alterações.");
    } finally {
      setSaving(false);
    }
  };

  const resetFilters = useCallback(() => {
    setStatusFilter("Todos");
    setSearchTerm("");
    setStartDate("");
    setEndDate("");
    setSelectedMonth(null); // null = "Todos" (todos os meses)
    setSelectedYear(currentYear);
  }, [currentYear]);

  // STATS
  const stats = useMemo(() => {
    const totalAppointments = filteredAppointments.length;
    const totalValue = filteredAppointments.reduce((sum, app) => sum + (app.value || 0), 0);
    const totalPatients = patientsData.length;
    return { totalAppointments, totalValue, totalPatients };
  }, [filteredAppointments, patientsData]);

  const availableYears = useMemo(() => generateYearRange(1), []);

  return {
    loadingData: contextLoading,
    patientsData,
    appointments,
    statusFilter,
    searchTerm,
    startDate,
    endDate,
    selectedMonth,
    selectedYear,
    setStatusFilter,
    setSearchTerm,
    setStartDate,
    setEndDate,
    setSelectedMonth,
    setSelectedYear,
    resetFilters,
    availableYears,
    expandedPatients,
    togglePatient,
    toggleAll,
    changedIds,
    saving,
    handleStatusChange,
    handleSave,
    stats,
    lockedAppointments,
    isAppointmentLocked,
    refreshAppointments,
  };
}
