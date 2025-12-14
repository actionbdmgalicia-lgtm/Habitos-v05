import React, { useState, useMemo } from 'react';
import { 
  ChevronLeft, ChevronRight, Layout, Info, TrendingUp, Calendar, 
  CheckCircle2, AlertCircle, Circle
} from 'lucide-react';
// CORRECCIÓN: He quitado XAxis, YAxis y CartesianGrid que no se usaban
import { 
  AreaChart, Area, Tooltip, ResponsiveContainer 
} from 'recharts';

// --- UTILIDADES ---
const getWeekNumber = (d: Date) => {
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return { year: d.getUTCFullYear(), week: weekNo };
};

const generateWeeks = (count: number) => {
  const weeks = [];
  const now = new Date();
  const current = getWeekNumber(now);
  
  for (let i = 0; i < count; i++) {
    weeks.unshift(`W${current.week}`);
    if (current.week === 1) {
      current.week = 52; 
      current.year -= 1;
    } else {
      current.week -= 1;
    }
  }
  return weeks;
};

// --- TIPOS ---
type Habit = {
  id: string;
  title: string;
  category: string;
  description: string;
  frequency: 'Semanal' | 'Mensual';
};

type Evaluation = {
  habitId: string;
  period: string;
  score: number;
};

// --- DATOS MAESTROS ---
const MASTER_HABITS: Habit[] = [
  { id: 'h1', category: 'Estrategia', title: 'Planificación Estratégica', description: 'Reunión de 1h los viernes para revisar objetivos.', frequency: 'Semanal' },
  { id: 'h2', category: 'Finanzas', title: 'Revisión de Caja', description: 'Cuadre diario de caja y bancos antes de las 18:00.', frequency: 'Semanal' },
  { id: 'h3', category: 'Operaciones', title: 'Limpieza 5S', description: 'Auditoría rápida de orden y limpieza en zona de almacén.', frequency: 'Mensual' },
  { id: 'h4', category: 'Ventas', title: 'Llamadas CRM', description: 'Registrar al menos 10 interacciones comerciales cualificadas.', frequency: 'Semanal' },
  { id: 'h5', category: 'Equipo', title: 'Reunión 1to1', description: 'Feedback individual con el equipo clave.', frequency: 'Mensual' },
];

// --- ESTILOS DE PUNTUACIÓN (NEÓN) ---
const SCORES = {
  0: { 
    label: "Sin Iniciar",
    class: "bg-slate-800 border-slate-700 text-slate-500 hover:border-slate-500",
    glow: "" 
  }, 
  1: { 
    label: "Inicios",
    class: "bg-rose-500/10 border-rose-500/50 text-rose-500", 
    glow: "shadow-[0_0_15px_rgba(244,63,94,0.4)] border-rose-500 bg-rose-500 text-white" 
  },   
  2: { 
    label: "Casi",
    class: "bg-amber-400/10 border-amber-400/50 text-amber-400", 
    glow: "shadow-[0_0_15px_rgba(251,191,36,0.4)] border-amber-400 bg-amber-400 text-black" 
  }, 
  3: { 
    label: "Consolidado",
    class: "bg-emerald-500/10 border-emerald-500/50 text-emerald-500", 
    glow: "shadow-[0_0_15px_rgba(16,185,129,0.5)] border-emerald-500 bg-emerald-500 text-white" 
  }  
};

export default function App() {
  const [weeksToShow, setWeeksToShow] = useState(6);
  const [expandedHabit, setExpandedHabit] = useState<string | null>(null);
  
  const [userHabits] = useState<Habit[]>(MASTER_HABITS);
  
  // Datos simulados
  const [evaluations, setEvaluations] = useState<Evaluation[]>([
    { habitId: 'h1', period: 'W40', score: 3 },
    { habitId: 'h2', period: 'W40', score: 1 },
    { habitId: 'h1', period: 'W41', score: 3 },
    { habitId: 'h1', period: 'W42', score: 2 },
  ]);

  const weeks = useMemo(() => generateWeeks(weeksToShow), [weeksToShow]);

  // Lógica de arrastre de valor (Copy previous)
  const getEffectiveScore = (habitId: string, targetPeriod: string) => {
    const exactMatch = evaluations.find(e => e.habitId === habitId && e.period === targetPeriod);
    if (exactMatch) return { score: exactMatch.score, isReal: true };

    // Buscar hacia atrás
    const currentIndex = weeks.indexOf(targetPeriod);
    if (currentIndex > 0) {
      const prevWeek = weeks[currentIndex - 1];
      const prevMatch = evaluations.find(e => e.habitId === habitId && e.period === prevWeek);
      // Solo arrastramos visualmente si hay un valor previo
      if (prevMatch) return { score: prevMatch.score, isReal: false };
    }

    return { score: 0, isReal: true }; // 0 Real por defecto si no hay nada antes
  };

  const handleScoreClick = (habitId: string, period: string) => {
    setEvaluations(prev => {
      const existing = prev.find(e => e.habitId === habitId && e.period === period);
      let nextScore = 0;
      
      if (existing) {
        nextScore = existing.score >= 3 ? 0 : existing.score + 1;
        return prev.map(e => e === existing ? { ...e, score: nextScore } : e);
      } else {
        const { score: prevScore } = getEffectiveScore(habitId, period);
        nextScore = prevScore >= 3 ? 0 : prevScore + 1;
        return [...prev, { habitId, period, score: nextScore }];
      }
    });
  };

  // Datos Grafico
  const chartData = useMemo(() => {
    return weeks.map(week => {
      let total = 0;
      userHabits.forEach(h => {
        const { score } = getEffectiveScore(h.id, week);
        total += (score / 3);
      });
      return { name: week, total };
    });
  }, [weeks, evaluations, userHabits]);

  // KPI Actual (Última semana)
  const currentKPI = useMemo(() => {
    const lastWeek = weeks[weeks.length - 1];
    const data = chartData.find(d => d.name === lastWeek);
    return data ? data.total.toFixed(1) : "0.0";
  }, [chartData, weeks]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500 selection:text-white pb-20">
      
      {/* --- NAVBAR --- */}
      <div className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg shadow-lg shadow-indigo-500/20">
              <Layout className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-white">Habit<span className="text-indigo-400">Master</span></h1>
              <p className="text-xs text-slate-500 font-medium">Enterprise Tracker</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg p-1">
              <button onClick={() => setWeeksToShow(Math.max(4, weeksToShow - 2))} className="p-1.5 hover:bg-slate-800 rounded-md text-slate-400 transition-colors"><ChevronLeft className="w-4 h-4"/></button>
              <span className="text-xs font-bold px-2 text-slate-300 w-24 text-center">{weeksToShow} Semanas</span>
              <button onClick={() => setWeeksToShow(Math.min(16, weeksToShow + 2))} className="p-1.5 hover:bg-slate-800 rounded-md text-slate-400 transition-colors"><ChevronRight className="w-4 h-4"/></button>
            </div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 border-2 border-slate-900"></div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 space-y-8">
        
        {/* --- HERO / KPIs --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Tarjeta KPI Principal */}
          <div className="col-span-1 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-10 -mt-10 transition-all group-hover:bg-indigo-500/20"></div>
            <h3 className="text-slate-400 text-sm font-semibold uppercase tracking-wider mb-2 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" /> Hábitos Consolidados
            </h3>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-black text-white tracking-tight">{currentKPI}</span>
              <span className="text-sm text-slate-500 font-medium">/ {userHabits.length} total</span>
            </div>
            <div className="mt-4 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)] transition-all duration-1000" 
                style={{ width: `${(parseFloat(currentKPI) / userHabits.length) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* Gráfico Miniatura */}
          <div className="col-span-1 md:col-span-2 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 h-48 md:h-auto flex flex-col">
             <h3 className="text-slate-400 text-sm font-semibold uppercase tracking-wider mb-2 flex items-center gap-2">
              <Calendar className="w-4 h-4" /> Evolución Temporal
            </h3>
            <div className="flex-1 w-full -ml-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }}
                    cursor={{ stroke: '#6366f1', strokeWidth: 1, strokeDasharray: '4 4' }}
                  />
                  <Area type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* --- TABLA MATRIZ --- */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto pb-4 custom-scrollbar">
            <table className="w-full min-w-[800px] border-collapse">
              <thead>
                <tr className="bg-slate-950/50 border-b border-slate-800">
                  <th className="text-left p-6 w-1/3 min-w-[300px]">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Hábito & Objetivo</span>
                  </th>
                  {weeks.map((week, idx) => (
                    <th key={week} className="p-4 text-center min-w-[80px]">
                      <div className={`flex flex-col items-center justify-center p-2 rounded-lg ${idx === weeks.length - 1 ? 'bg-indigo-500/10 border border-indigo-500/20' : ''}`}>
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Sem</span>
                        <span className={`text-sm font-bold ${idx === weeks.length - 1 ? 'text-indigo-400' : 'text-slate-300'}`}>{week}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {userHabits.map(habit => {
                  const isExpanded = expandedHabit === habit.id;
                  return (
                    <React.Fragment key={habit.id}>
                      <tr className="group hover:bg-slate-800/30 transition-colors">
                        <td className="p-6 align-middle">
                          <div className="flex items-start gap-4">
                            {/* Botón Expansión */}
                            <button 
                              onClick={() => setExpandedHabit(isExpanded ? null : habit.id)}
                              className={`mt-1 p-1 rounded-md transition-colors ${isExpanded ? 'bg-slate-700 text-white' : 'text-slate-600 hover:text-white hover:bg-slate-800'}`}
                            >
                              {isExpanded ? <ChevronLeft className="w-4 h-4 -rotate-90" /> : <ChevronRight className="w-4 h-4" />}
                            </button>
                            
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                                  habit.frequency === 'Semanal' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-purple-500/10 border-purple-500/30 text-purple-400'
                                }`}>
                                  {habit.frequency}
                                </span>
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-500 border border-slate-700">
                                  {habit.category}
                                </span>
                              </div>
                              <div className="font-semibold text-slate-200 text-base">{habit.title}</div>
                            </div>
                          </div>
                        </td>
                        
                        {/* Celdas Puntuación */}
                        {weeks.map(week => {
                          const { score, isReal } = getEffectiveScore(habit.id, week);
                          // Estilo base
                          const baseStyle = SCORES[score as keyof typeof SCORES];
                          // Si es real, brilla. Si es copia, es mate y opaco.
                          const finalClass = isReal 
                            ? baseStyle.glow + " scale-100 opacity-100" 
                            : baseStyle.class + " scale-90 opacity-40 border-dashed hover:opacity-100 hover:border-solid";

                          return (
                            <td key={week} className="p-2 text-center align-middle">
                              <button
                                onClick={() => handleScoreClick(habit.id, week)}
                                className={`
                                  w-10 h-10 rounded-xl border-2 flex items-center justify-center mx-auto
                                  font-bold text-lg transition-all duration-300
                                  ${finalClass}
                                `}
                                title={isReal ? `Valor: ${score}` : "Valor arrastrado (Click para confirmar)"}
                              >
                                {score > 0 && score}
                                {score === 0 && <div className="w-1.5 h-1.5 rounded-full bg-slate-700"></div>}
                              </button>
                            </td>
                          );
                        })}
                      </tr>

                      {/* Detalles Expandidos */}
                      {isExpanded && (
                        <tr className="bg-slate-900/80">
                          <td colSpan={weeks.length + 1} className="p-0 border-b border-slate-800">
                            <div className="p-4 pl-16 flex items-start gap-3 bg-slate-800/30 mx-4 mb-4 rounded-lg border border-slate-700/50">
                              <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                              <div>
                                <h4 className="text-sm font-bold text-slate-300 mb-1">Detalle del Hábito</h4>
                                <p className="text-sm text-slate-400 leading-relaxed">{habit.description}</p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* --- LEYENDA --- */}
        <div className="flex flex-wrap justify-center gap-6 py-6 border-t border-slate-800">
          {[
            { v: 0, label: "Pendiente", icon: Circle, color: "text-slate-600" },
            { v: 1, label: "Inicios", icon: AlertCircle, color: "text-rose-500" },
            { v: 2, label: "Casi Consolidado", icon: AlertCircle, color: "text-amber-400" },
            { v: 3, label: "Hábito Logrado", icon: CheckCircle2, color: "text-emerald-500 shadow-emerald-500/50" }
          ].map((item) => (
            <div key={item.v} className="flex items-center gap-2 px-4 py-2 bg-slate-900 rounded-full border border-slate-800">
              <item.icon className={`w-4 h-4 ${item.color}`} />
              <span className="text-sm font-medium text-slate-400">{item.label} <span className="text-slate-600 ml-1">({item.v})</span></span>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}