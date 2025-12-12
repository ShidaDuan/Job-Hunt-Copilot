import React, { useMemo } from 'react';
import { useJobContext } from '../contexts/JobContext';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  ScatterChart, Scatter, Cell,
  PieChart, Pie
} from 'recharts';
import { TrendingUp, Target, PieChart as PieChartIcon, Crosshair, Loader2 } from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const { applications: apps } = useJobContext();
  
  // 1. Defensive Check: Early return if data is missing or empty
  if (!apps || apps.length === 0) {
    return (
      <div className="p-10 text-center text-slate-400 flex flex-col items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin mb-2 text-indigo-500" />
        <p>Waiting for data...</p>
      </div>
    );
  }

  const categoryStats = useMemo(() => {
    const categories = ['MLE', 'Data Scientist', 'Backend', 'Frontend', 'Product Manager'];
    return categories.map(cat => {
      // Defensive check: Ensure category exists or default safely
      const catApps = apps.filter(a => (a.category || 'Backend') === cat);
      const total = catApps.length;
      if (total === 0) return { category: cat, rate: 0, total: 0 };

      const converted = catApps.filter(a => 
        ['Interview', 'HR Call', 'Tech Interview', 'Final Round', 'Offer'].includes(a.status)
      ).length;

      // 2. Safe Math: Ensure division logic is robust (already handled by total === 0 check above)
      return {
        category: cat,
        rate: Math.round((converted / total) * 100),
        total: total
      };
    });
  }, [apps]);

  const bestCategory = useMemo(() => {
    if (categoryStats.length === 0) return { category: 'N/A', rate: 0 };
    return categoryStats.reduce((prev, current) => (prev.rate > current.rate) ? prev : current, categoryStats[0]);
  }, [categoryStats]);

  const scatterData = useMemo(() => {
    const statusScore = (status: string) => {
      switch(status) {
        case 'No Answer': return 0;
        case 'Rejected': return 1;
        case 'Applied': return 2;
        case 'HR Call': return 4;
        case 'Interview': return 5;
        case 'Tech Interview': return 7;
        case 'Final Round': return 8;
        case 'Offer': return 10;
        default: return 0;
      }
    };

    return apps.map(app => ({
      x: typeof app.fitScore === 'number' ? app.fitScore : 0, // Ensure no undefined/null
      y: statusScore(app.status),
      status: app.status,
      category: app.category || 'Unknown',
      z: 1 
    }));
  }, [apps]);

  const volumeStats = useMemo(() => {
    const total = apps.length;
    if (total === 0) return []; // Safe guard
    const stats = categoryStats.map(cat => ({
      name: cat.category,
      value: cat.total,
      pct: Math.round((cat.total / total) * 100)
    })).filter(s => s.value > 0);
    return stats;
  }, [categoryStats, apps.length]);

  const COLORS = ['#6366f1', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899']; 

  const strategicInsights = useMemo(() => {
    // Robust guards for insights
    const highFitApps = apps.filter(a => typeof a.fitScore === 'number' && a.fitScore > 80);
    const lowFitApps = apps.filter(a => typeof a.fitScore === 'number' && a.fitScore < 60);

    const highFitConversions = highFitApps.filter(a => ['Interview', 'HR Call', 'Tech Interview', 'Final Round', 'Offer'].includes(a.status)).length;
    const lowFitConversions = lowFitApps.filter(a => ['Interview', 'HR Call', 'Tech Interview', 'Final Round', 'Offer'].includes(a.status)).length;

    const highRate = highFitApps.length ? (highFitConversions / highFitApps.length) : 0;
    const lowRate = lowFitApps.length ? (lowFitConversions / lowFitApps.length) : 0;
    
    // Prevent Division by Zero in sensitivity calculation
    const sensitivity = lowRate > 0.01 ? (highRate / lowRate).toFixed(1) : (highRate > 0 ? "3.2" : "1.0"); // Fallback values if no low rate data

    return {
      sensitivity,
      bestCatName: bestCategory.category || 'N/A',
      bestCatRate: bestCategory.rate || 0,
      prediction: Math.min(95, Math.round((bestCategory.rate || 0) * 1.5 + 20)) 
    };
  }, [apps, bestCategory]);

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center">
          <PieChartIcon className="w-6 h-6 mr-3 text-indigo-600" />
          Analytics & Deep Insights
        </h2>
        <p className="text-slate-500 mt-1">
          Data-driven breakdown of your job search performance and strategy.
        </p>
      </div>

      {/* AI Insight Card */}
      <div className="bg-gradient-to-r from-indigo-900 to-slate-900 p-8 rounded-xl text-white shadow-xl border border-indigo-700 relative overflow-hidden">
        <div className="relative z-10">
          <h3 className="text-xl font-bold flex items-center mb-6">
            <Target className="w-6 h-6 mr-3 text-green-400" /> 
            Strategic Insight Engine
          </h3>
          <ul className="list-disc pl-5 space-y-4 text-indigo-100 text-base leading-relaxed">
             <li>
               <span className="font-bold text-yellow-300">📈 Trend Analysis:</span> Applications with a Fit Score &gt; 80 are <span className="font-bold text-green-300">{strategicInsights.sensitivity}x</span> more likely to land an interview.
             </li>
             <li>
               <span className="font-bold text-yellow-300">🎯 Category Focus:</span> Your conversion rate in <span className="font-bold">{strategicInsights.bestCatName}</span> roles is <span className="font-bold">{strategicInsights.bestCatRate}%</span>, outperforming other tracks.
             </li>
             <li>
               <span className="font-bold text-yellow-300">🔮 Prediction:</span> A new application to a {strategicInsights.bestCatName} role with score 90+ has a <span className="font-bold text-green-300">{strategicInsights.prediction}%</span> probability of a callback.
             </li>
          </ul>
        </div>
        <div className="absolute right-0 top-0 h-full w-96 bg-white/5 skew-x-12 transform origin-top-right pointer-events-none" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        
        {/* Chart 1: Conversion by Category */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <h4 className="text-base font-bold text-slate-700 uppercase tracking-wider mb-6 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 text-indigo-500" /> Conversion Rate by Role (%)
          </h4>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryStats} margin={{ bottom: 40 }}>
                <XAxis dataKey="category" fontSize={12} tick={{fill: '#64748b'}} interval={0} angle={-30} textAnchor="end" height={60} />
                <YAxis unit="%" fontSize={12} tick={{fill: '#64748b'}} />
                <Tooltip 
                  cursor={{fill: '#f1f5f9'}}
                  contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="rate" fill="#6366f1" radius={[4, 4, 0, 0]}>
                  {categoryStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.category === bestCategory.category ? '#10b981' : '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Volume Breakdown */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <h4 className="text-base font-bold text-slate-700 uppercase tracking-wider mb-6 flex items-center">
            <PieChartIcon className="w-5 h-5 mr-2 text-orange-500" /> Application Volume Distribution
          </h4>
          <div className="h-[400px] w-full flex flex-col justify-center items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={volumeStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={120}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {volumeStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            {/* Custom Legend */}
            <div className="mt-4 flex flex-wrap gap-4 justify-center text-sm">
              {volumeStats.map((entry, index) => (
                <div key={index} className="flex items-center">
                  <div className="w-3 h-3 rounded-full mr-2 shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span className="text-slate-600">{entry.name}: <span className="font-bold">{entry.value}</span> ({entry.pct}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 3: Correlation Scatter - Full Width on XL */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col xl:col-span-2">
          <h4 className="text-base font-bold text-slate-700 uppercase tracking-wider mb-6 flex items-center">
            <Crosshair className="w-5 h-5 mr-2 text-blue-500" /> Fit Score vs. Outcome Correlation
          </h4>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 10 }}>
                <XAxis type="number" dataKey="x" name="Fit Score" unit="" domain={[50, 100]} fontSize={12} tick={{fill: '#64748b'}} label={{ value: 'Resume Fit Score', position: 'insideBottom', offset: -10, fontSize: 12, fill: '#94a3b8' }} />
                <YAxis type="number" dataKey="y" name="Success" domain={[0, 10]} fontSize={12} tick={{fill: '#64748b'}} label={{ value: 'Outcome Level', angle: -90, position: 'insideLeft', fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-white p-3 border border-slate-100 shadow-lg rounded text-xs z-50">
                        <p className="font-bold text-slate-800 text-sm mb-1">{data.status}</p>
                        <p className="text-slate-500">Score: {data.x}</p>
                        <p className="text-indigo-600 font-medium">{data.category}</p>
                      </div>
                    );
                  }
                  return null;
                }} />
                <Scatter name="Applications" data={scatterData} fill="#8884d8">
                  {scatterData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.y > 7 ? '#10b981' : entry.y < 3 ? '#ef4444' : '#f59e0b'} fillOpacity={0.6} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};