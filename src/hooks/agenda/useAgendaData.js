// ============================================
// 📁 src/hooks/agenda/useAgendaData.js
// Responsabilidade: Fetch de appointments, availability e whatsapp config
// Refatorado para usar AppointmentsContext
// ============================================

import { useState, useEffect, useMemo } from "react";
import { auth, db } from "../../services/firebase/config";
import { doc, getDoc } from "firebase/firestore";
import { useAppointments } from "../../contexts/AppointmentsContext";
import { getAvailability } from "../../services/firebase/availability.service";
import { formatDateToQuery } from "../../utils/filters/dateFilters";
import { sortAppointments } from "../../utils/filters/appointmentFilters";
import { logError } from "../../utils/logger/logger";

export const useAgendaData = (currentDate) => {
  const user = auth.currentUser;
  const currentDateStr = formatDateToQuery(currentDate);

  // Usar appointments do Context (real-time updates)
  const { appointments: allAppointments } = useAppointments();

  // Filtrar appointments para a data atual
  const appointments = useMemo(() => {
    const filtered = allAppointments.filter(app => app.date === currentDateStr);
    return sortAppointments(filtered);
  }, [allAppointments, currentDateStr]);

  // Estado para permitir atualizações locais (compatibilidade com useAgenda)
  const [localAppointments, setLocalAppointments] = useState([]);

  // Sincronizar appointments do context com estado local
  useEffect(() => {
    setLocalAppointments(appointments);
  }, [appointments]);

  const [availability, setAvailability] = useState([]);
  const [whatsappConfig, setWhatsappConfig] = useState(null);

  // Buscar config do médico
  useEffect(() => {
    if (!user) return;

    const fetchDoctorConfig = async () => {
      const snap = await getDoc(doc(db, "doctors", user.uid));
      if (snap.exists()) {
        setWhatsappConfig(
          snap.data().whatsappConfig || {
            intro: "Olá",
            body: "Sua sessão está agendada",
            footer: "",
            showValue: false,
          }
        );
      }
    };

    fetchDoctorConfig();
  }, [user]);

  // Buscar availability
  useEffect(() => {
    if (!user) return;

    const fetchAvailability = async () => {
      try {
        const result = await getAvailability(user.uid);
        if (result.success) {
          setAvailability(result.data || []);
        }
      } catch (err) {
        logError("Erro ao buscar disponibilidade:", err);
      }
    };

    fetchAvailability();
  }, [user]);

  const refreshAvailability = async () => {
    if (!user) return;
    try {
      const result = await getAvailability(user.uid);
      if (result.success) {
        setAvailability(result.data || []);
      }
    } catch (err) {
      logError("Erro ao atualizar disponibilidade:", err);
    }
  };

  // Função para atualizar appointments localmente (compatibilidade)
  // O context vai atualizar automaticamente via onSnapshot
  const setAppointments = (updater) => {
    if (typeof updater === 'function') {
      setLocalAppointments(updater);
    } else {
      setLocalAppointments(updater);
    }
  };

  return {
    appointments: localAppointments,
    setAppointments,
    availability,
    setAvailability,
    whatsappConfig,
    refreshAvailability,
  };
};
