// ============================================
// 📁 src/hooks/appointments/usePublicSchedule.integration.test.js
// Testes de integração para usePublicSchedule
// ============================================

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { usePublicSchedule } from './usePublicSchedule';
import { getDoctorBySlug } from '../../services/firebase/doctors.service';
import { getAvailability } from '../../services/firebase/availability.service';
import {
  getPublicScheduleAppointments,
  createPublicAppointment as createPublicAppointmentService,
} from '../../services/appointments/publicAppointment.service';

function futureDateIso(daysFromNow = 10) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}

// Mock dos serviços - usar caminhos absolutos ou relativos corretos
vi.mock('../../services/firebase/doctors.service', () => ({
  getDoctorBySlug: vi.fn(),
}));

vi.mock('../../services/firebase/availability.service', () => ({
  getAvailability: vi.fn(),
}));

vi.mock('../../services/appointments/publicAppointment.service', () => ({
  getPublicScheduleAppointments: vi.fn(),
  createPublicAppointment: vi.fn(),
}));

describe('usePublicSchedule Integration', () => {
  const mockDoctor = {
    id: 'doctor-123',
    slug: 'dr-teste',
    name: 'Dr. Teste',
    whatsapp: '11987654321',
    plan: 'free',
    appointmentTypeConfig: {
      mode: 'allow_choice',
      fixedType: 'online',
      defaultValueOnline: 0,
      defaultValuePresencial: 0,
      locations: [],
    },
    publicScheduleConfig: {
      period: 'all_future',
    },
  };

  const mockAvailability = [
    {
      id: 'avail-1',
      doctorId: 'doctor-123',
      date: '2024-01-15',
      slots: ['10:00', '11:00', '14:00'],
    },
  ];

  const mockAppointments = [];

  beforeEach(() => {
    vi.clearAllMocks();
    
    getDoctorBySlug.mockResolvedValue({
      success: true,
      data: mockDoctor,
    });

    getAvailability.mockResolvedValue({
      success: true,
      data: mockAvailability,
    });

    getPublicScheduleAppointments.mockResolvedValue({
      success: true,
      data: mockAppointments,
    });
  });

  it('deve buscar médico por slug ao inicializar', async () => {
    const { result } = renderHook(() => usePublicSchedule('dr-teste'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(getDoctorBySlug).toHaveBeenCalledWith('dr-teste');
    expect(result.current.doctor).toEqual(mockDoctor);
  });

  it('deve buscar disponibilidade do médico', async () => {
    const { result } = renderHook(() => usePublicSchedule('dr-teste'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(getAvailability).toHaveBeenCalledWith('doctor-123');
    expect(result.current.availability).toBeDefined();
  });

  it('deve buscar agendamentos do médico', async () => {
    const { result } = renderHook(() => usePublicSchedule('dr-teste'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(getPublicScheduleAppointments).toHaveBeenCalledWith('dr-teste');
  });

  it('deve criar agendamento com dados corretos', async () => {
    createPublicAppointmentService.mockResolvedValue({
      success: true,
      appointmentId: 'appt-123',
      message: 'Agendamento criado com sucesso',
    });

    const { result } = renderHook(() => usePublicSchedule('dr-teste'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Selecionar slot
    await act(async () => {
      result.current.handleSlotSelect(
        { id: 'avail-1', date: '2024-01-15', slots: ['10:00'] },
        '10:00'
      );
    });

    expect(result.current.selectedSlot).toBeDefined();
    expect(result.current.selectedSlot.date).toBe('2024-01-15');
    expect(result.current.selectedSlot.time).toBe('10:00');

    // Criar agendamento
    const formData = {
      patientName: 'João Silva',
      patientWhatsapp: '11987654321',
      appointmentType: 'online',
    };

    await act(async () => {
      const appointmentResult = await result.current.createAppointment(formData);
      expect(appointmentResult.success).toBe(true);
    });

    expect(createPublicAppointmentService).toHaveBeenCalledWith(
      expect.objectContaining({
        doctorSlug: 'dr-teste',
        date: '2024-01-15',
        time: '10:00',
        patientName: 'João Silva',
        patientWhatsapp: '11987654321',
        appointmentType: 'online',
      })
    );
  });

  it('deve filtrar disponibilidade corretamente', async () => {
    const { result } = renderHook(() => usePublicSchedule('dr-teste'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.availability).toBeDefined();
    expect(Array.isArray(result.current.availability)).toBe(true);
  });

  it('deve calcular limite de agendamentos corretamente', async () => {
    const { result } = renderHook(() => usePublicSchedule('dr-teste'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.limitReached).toBeDefined();
    expect(typeof result.current.limitReached).toBe('boolean');
  });

  it('deve retornar erro quando médico não é encontrado', async () => {
    getDoctorBySlug.mockResolvedValue({
      success: false,
      error: 'Médico não encontrado',
    });

    const { result } = renderHook(() => usePublicSchedule('slug-invalido'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('Médico não encontrado');
    expect(result.current.doctor).toBeNull();
  });

  it('deve lidar com erro ao criar agendamento', async () => {
    createPublicAppointmentService.mockResolvedValue({
      success: false,
      error: 'Erro ao criar agendamento',
    });

    const { result } = renderHook(() => usePublicSchedule('dr-teste'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      result.current.handleSlotSelect(
        { id: 'avail-1', date: '2024-01-15', slots: ['10:00'] },
        '10:00'
      );
    });

    const formData = {
      patientName: 'João Silva',
      patientWhatsapp: '11987654321',
    };

    await act(async () => {
      const appointmentResult = await result.current.createAppointment(formData);
      expect(appointmentResult.success).toBe(false);
      expect(appointmentResult.error).toBe('Erro ao criar agendamento');
    });
  });

  it('deve selecionar slot corretamente', async () => {
    const { result } = renderHook(() => usePublicSchedule('dr-teste'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const day = { id: 'avail-1', date: '2024-01-15', slots: ['10:00', '11:00'] };

    await act(async () => {
      result.current.handleSlotSelect(day, '10:00');
    });

    expect(result.current.selectedSlot).toBeDefined();
    expect(result.current.selectedSlot.date).toBe('2024-01-15');
    expect(result.current.selectedSlot.time).toBe('10:00');
  });

  it('deve exibir apenas slots livres quando há appointments Confirmado', async () => {
    const future = futureDateIso(14);
    const mockAvailabilityDay = {
      id: 'avail-future',
      doctorId: 'doctor-123',
      date: future,
      slots: ['09:00', '10:00', '11:00', '14:00', '15:00'],
    };

    getAvailability.mockResolvedValue({
      success: true,
      data: [mockAvailabilityDay],
    });

    getPublicScheduleAppointments.mockResolvedValue({
      success: true,
      data: [
        { date: future, time: '09:00', status: 'Confirmado', appointmentType: null, location: null },
        { date: future, time: '10:00', status: 'Confirmado', appointmentType: null, location: null },
        { date: future, time: '11:00', status: 'Confirmado', appointmentType: null, location: null },
        { date: future, time: '14:00', status: 'Confirmado', appointmentType: null, location: null },
      ],
    });

    const { result } = renderHook(() => usePublicSchedule('dr-teste'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const day = result.current.availability.find((d) => d.date === future);
    expect(day).toBeDefined();
    const times = (day.slots || []).map((s) => (typeof s === 'string' ? s : s.time));
    expect(times.length).toBe(1);
    expect(times).toContain('15:00');
  });

  it('deve entrar em modo degradado quando getPublicScheduleAppointments falha (sem bloquear a página)', async () => {
    getPublicScheduleAppointments.mockResolvedValue({
      success: false,
      error: 'Erro ao carregar horários ocupados',
    });

    const { result } = renderHook(() => usePublicSchedule('dr-teste'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.publicScheduleDegraded).toBe(true);
    expect(result.current.doctor).toEqual(mockDoctor);
  });
});
