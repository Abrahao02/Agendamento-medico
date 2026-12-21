// Documentation-only renderer. Uses real pages with isolated, fictional hook data.
// No production entry point, Firebase session, or remote service is used.
import { createServer, loadConfigFromFile, mergeConfig } from 'vite';
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const noop = '() => {}';
const appointments = [
  { id: 'demo-1', patientName: 'Paciente Exemplo A', patientWhatsapp: '00000000000', date: '2026-12-21', time: '09:00', status: 'Confirmado', value: 180, appointmentType: 'presencial', location: 'Consultório demonstrativo' },
  { id: 'demo-2', patientName: 'Paciente Exemplo B', patientWhatsapp: '00000000000', date: '2026-12-21', time: '10:00', status: 'Pendente', value: 180, appointmentType: 'online' },
  { id: 'demo-3', patientName: 'Paciente Exemplo C', patientWhatsapp: '00000000000', date: '2026-12-21', time: '14:00', status: 'Msg enviada', value: 180, appointmentType: 'presencial', location: 'Consultório demonstrativo' },
];
const dashboard = {
  loading: false, doctorSlug: 'profissional-exemplo', isLimitReached: false,
  selectedDateFrom: '2026-12-01', selectedDateTo: '2026-12-31', selectedLocation: '', availableLocations: [],
  stats: { totalAppointments: 24, slotsOpen: 16, revenueRealized: 3240, revenuePredicted: 1080, revenueAtRisk: 360, totalExpenses: 850, netIncome: 2390 },
  statusSummary: { confirmed: 18, pending: 6 },
  detailsSummary: { newPatients: 8, newPatientsTotal: 8, messagesSent: 6, messagesSentTotal: 6, noShow: 0, noShowTotal: 0, cancelled: 2, cancelledTotal: 2 },
  upcomingAppointments: appointments, filteredAppointments: appointments, filteredAvailability: [], patients: [], expenses: [],
  financialChartData: [], monthlyData: [], financialForecast: {}, financialBreakdown: {}, previousMonthsSummary: {}, futureMonthsComparison: {},
};
const dashboardModule = `const data = ${JSON.stringify(dashboard)}; export const useDashboard = () => ({ ...data, ${['setSelectedDateFrom','setSelectedDateTo','setSelectedMonth','setSelectedYear','setSelectedLocation','resetFilters'].map(k=>`${k}: ${noop}`).join(',')} });`;
const agendaModule = `const appointments = ${JSON.stringify(appointments)}; export default function useAgenda() { return {
  appointments, activeAppointments: appointments, statusUpdates: Object.fromEntries(appointments.map(a=>[a.id,a.status])),
  referenceNames: Object.fromEntries(appointments.map(a=>[a.id,a.patientName])), patientStatus: {}, lockedAppointments: new Set(), patients: [],
  doctor: { name: 'Profissional Exemplo', appointmentTypeConfig: { mode: 'disabled', locations: [] } },
  totalSlots: 5, freeSlots: ['11:00','15:00'], stats: { confirmed: 1, pending: 2 }, occupancyRate: 60,
  ${['handleStatusChange','handleAddPatient','handleSendWhatsapp','handleRemoveSlot','handleAddSlot','handleBookAppointment','handleDeleteAppointment','handleMarkAsCancelled'].map(k=>`${k}: ${noop}`).join(',')}
}; }`;
const layoutModule = `export function useDashboardLayout() { return { sidebarOpen: window.innerWidth > 768, isDesktop: window.innerWidth > 768, doctorName: 'Profissional Exemplo', plan: 'pro', appointmentsThisMonth: 24, isLimitReached: false, loading: false, toggleSidebar: ${noop}, closeSidebar: ${noop} }; }`;
const configModule = `import { initializeApp } from 'firebase/app'; import { getAuth } from 'firebase/auth'; import { getFirestore } from 'firebase/firestore'; const app = initializeApp({ apiKey: 'portfolio-fictional-key', projectId: 'portfolio-fictional', appId: '1:000:web:demo' }); export const auth = getAuth(app); export const db = getFirestore(app); export default app;`;
const entry = `import React from 'react'; import {createRoot} from 'react-dom/client'; import {MemoryRouter,Routes,Route} from 'react-router-dom'; import {ToastProvider} from '/src/components/common/Toast'; import Dashboard from '/src/pages/Dashboard.jsx'; import Agenda from '/src/pages/Agenda.jsx'; import DashboardLayout from '/src/pages/DashboardLayout.jsx'; import '/src/index.css'; const path=new URLSearchParams(location.search).get('view')==='agenda'?'/dashboard/appointments':'/dashboard'; createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={[path]}><ToastProvider><Routes><Route path='/dashboard' element={<DashboardLayout/>}><Route index element={<Dashboard/>}/><Route path='appointments' element={<Agenda/>}/></Route></Routes></ToastProvider></MemoryRouter>);`;

await mkdir('test-results/portfolio', { recursive: true });
await mkdir('docs/images', { recursive: true });
await writeFile('test-results/portfolio/entry.jsx', entry);
const replacements = new Map([
  ['/src/hooks/dashboard/useDashboard.js', dashboardModule],
  ['/src/hooks/agenda/useAgenda.js', agendaModule],
  ['/src/hooks/common/useDashboardLayout.js', layoutModule],
  ['/src/services/firebase/config.js', configModule],
]);
const { config: baseConfig } = await loadConfigFromFile({ command: 'serve', mode: 'development' });
const server = await createServer(mergeConfig(baseConfig, {
  configFile: false,
  server: { host: '127.0.0.1', port: 5178, strictPort: true },
  plugins: [{ name: 'isolated-portfolio-fixtures', enforce: 'pre',
    transform(code, id) { const normalized=id.replaceAll('\\','/').split('?')[0]; for (const [suffix, replacement] of replacements) { if(normalized.endsWith(suffix)) return { code: replacement, map: null }; } },
    configureServer(dev) { dev.middlewares.use('/portfolio-preview', async (req,res,next)=>{ if(req.url.startsWith('/@')) return next(); const html=await dev.transformIndexHtml('/portfolio-preview', '<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fictional portfolio preview</title></head><body><div id="root"></div><script type="module" src="/test-results/portfolio/entry.jsx"></script></body></html>'); res.setHeader('Content-Type','text/html');res.end(html); }); }
  }],
}));
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block' });
  const blocked = new Set();
  await context.route('**/*', route => { const url=new URL(route.request().url()); if(url.origin==='http://127.0.0.1:5178') return route.continue(); blocked.add(url.origin); return route.abort(); });
  const page=await context.newPage();
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.clock.install({ time: new Date('2026-12-21T08:00:00-03:00') });
  for (const view of ['dashboard','agenda']) {
    await page.goto(`http://127.0.0.1:5178/portfolio-preview?view=${view}`);
    await page.getByText(view==='dashboard'?'Painel de Controle':'Paciente Exemplo A', {exact:true}).waitFor();
    await page.screenshot({ path: `docs/images/${view}-demo.png`, fullPage: true, animations: 'disabled' });
    await page.setViewportSize({width:390,height:844});
    await page.reload();
    await page.getByText(view==='dashboard'?'Painel de Controle':'Paciente Exemplo A', {exact:true}).waitFor();
    await page.screenshot({path:`test-results/portfolio/${view}-mobile.png`,fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:1080});
  }
  if(errors.length) throw new Error(errors.join('\n'));
  console.log('Created dashboard and agenda screenshots using fictional hook fixtures. External requests blocked:', [...blocked]);
} finally { await browser?.close(); await server.close(); }
