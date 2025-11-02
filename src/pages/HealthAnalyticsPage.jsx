import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";
import { Activity, TrendingUp, Info } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

export default function HealthAnalyticsPage() {
  const { user } = useAuth();
  const [selectedRange, setSelectedRange] = useState("6months");

  // Note: This is demo data. In a real implementation, this would come from:
  // - Medical devices/wearables API
  // - Manual health data entry by patient
  // - Doctor-entered vitals from appointments
  // - Integration with health monitoring systems
  
  const bloodPressureData = [
    { month: "Jan", systolic: 120, diastolic: 80 },
    { month: "Feb", systolic: 122, diastolic: 81 },
    { month: "Mar", systolic: 121, diastolic: 80 },
    { month: "Apr", systolic: 119, diastolic: 79 },
    { month: "May", systolic: 120, diastolic: 80 },
    { month: "Jun", systolic: 118, diastolic: 78 },
  ];

  const glucoseData = [
    { month: "Jan", value: 95 },
    { month: "Feb", value: 92 },
    { month: "Mar", value: 94 },
    { month: "Apr", value: 93 },
    { month: "May", value: 95 },
    { month: "Jun", value: 94 },
  ];

  const weightData = [
    { month: "Jan", weight: 74 },
    { month: "Feb", weight: 74 },
    { month: "Mar", weight: 73.5 },
    { month: "Apr", weight: 73 },
    { month: "May", weight: 73 },
    { month: "Jun", weight: 73 },
  ];

  const heartRateData = [
    { month: "Jan", rate: 70 },
    { month: "Feb", rate: 72 },
    { month: "Mar", rate: 74 },
    { month: "Apr", rate: 73 },
    { month: "May", rate: 71 },
    { month: "Jun", rate: 72 },
  ];

  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/95 backdrop-blur-sm border border-gray-200 rounded-lg shadow-lg p-3">
          <p className="font-semibold text-gray-900">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.dataKey}: {entry.value}
              {entry.dataKey === 'rate' ? ' bpm' : 
               entry.dataKey === 'weight' ? ' kg' :
               entry.dataKey === 'value' ? ' mg/dL' : ' mmHg'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              Health Analytics
            </h1>
            <p className="text-gray-600 mt-2">Track and monitor your health metrics over time</p>
          </div>
          <div className="relative">
            <select 
              value={selectedRange}
              onChange={(e) => setSelectedRange(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-xl bg-white text-gray-900 shadow-sm hover:shadow-md transition-all duration-200 appearance-none cursor-pointer pr-10 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="6months">Last 6 months</option>
              <option value="1year">Last year</option>
              <option value="all">All time</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-500">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>

        {/* Demo Data Notice */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="font-semibold text-blue-900 mb-1">Demo Health Data</h3>
              <p className="text-sm text-blue-800">
                This page shows sample health analytics. In a production system, this data would be:
              </p>
              <ul className="text-sm text-blue-800 mt-2 space-y-1 ml-4">
                <li>• Synced from wearable devices (smartwatch, fitness tracker)</li>
                <li>• Manually logged by you through a health diary</li>
                <li>• Recorded by doctors during appointments</li>
                <li>• Integrated with medical monitoring equipment</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Blood Pressure Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">Blood Pressure</h3>
                  <p className="text-sm text-gray-600 mt-1">Systolic / Diastolic (mmHg)</p>
                </div>
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                  <Activity className="w-5 h-5 text-green-600" />
                </div>
              </div>
              
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={bloodPressureData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis 
                      dataKey="month" 
                      stroke="#9ca3af" 
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#9ca3af" 
                      domain={[0, 140]} 
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Line 
                      type="monotone" 
                      dataKey="systolic" 
                      stroke="#10b981" 
                      strokeWidth={3} 
                      dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }} 
                      activeDot={{ r: 6, fill: '#059669' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="diastolic" 
                      stroke="#3b82f6" 
                      strokeWidth={3} 
                      dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }} 
                      activeDot={{ r: 6, fill: '#2563eb' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-100">
                <div>
                  <p className="text-sm text-gray-600">Latest Reading</p>
                  <p className="text-2xl font-bold text-gray-900">120/80</p>
                </div>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-gray-600">Systolic</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span className="text-sm text-gray-600">Diastolic</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Blood Glucose Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">Blood Glucose</h3>
                  <p className="text-sm text-gray-600 mt-1">Fasting glucose level (mg/dL)</p>
                </div>
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                </div>
              </div>
              
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={glucoseData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis 
                      dataKey="month" 
                      stroke="#9ca3af" 
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#9ca3af" 
                      domain={[0, 140]} 
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar 
                      dataKey="value" 
                      fill="#10b981" 
                      radius={[6, 6, 0, 0]}
                      className="hover:opacity-80 transition-opacity"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-100">
                <div>
                  <p className="text-sm text-gray-600">Avg Glucose (6 months)</p>
                  <p className="text-2xl font-bold text-gray-900">94 mg/dL</p>
                </div>
                <div className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                  Normal Range
                </div>
              </div>
            </div>
          </div>

          {/* Weight Trend Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">Weight Trend</h3>
                  <p className="text-sm text-gray-600 mt-1">Body weight (kg)</p>
                </div>
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5" />
                  </svg>
                </div>
              </div>
              
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis 
                      dataKey="month" 
                      stroke="#9ca3af" 
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#9ca3af" 
                      domain={[70, 80]} 
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Line 
                      type="monotone" 
                      dataKey="weight" 
                      stroke="#10b981" 
                      strokeWidth={3} 
                      dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }} 
                      activeDot={{ r: 6, fill: '#059669' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-100">
                <div>
                  <p className="text-sm text-gray-600">Current Weight</p>
                  <p className="text-2xl font-bold text-gray-900">73 kg</p>
                </div>
                <div className="text-sm text-gray-600">
                  <span className="text-green-600 font-medium">↓ 1kg</span> from Jan
                </div>
              </div>
            </div>
          </div>

          {/* Heart Rate Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">Heart Rate</h3>
                  <p className="text-sm text-gray-600 mt-1">Average resting heart rate (bpm)</p>
                </div>
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                </div>
              </div>
              
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={heartRateData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis 
                      dataKey="month" 
                      stroke="#9ca3af" 
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#9ca3af" 
                      domain={[65, 80]} 
                      fontSize={12}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Line 
                      type="monotone" 
                      dataKey="rate" 
                      stroke="#10b981" 
                      strokeWidth={3} 
                      dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }} 
                      activeDot={{ r: 6, fill: '#059669' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-100">
                <div>
                  <p className="text-sm text-gray-600">Resting HR</p>
                  <p className="text-2xl font-bold text-gray-900">72 bpm</p>
                </div>
                <div className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                  Healthy
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Implementation Note */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-3">💡 Future Enhancement</h3>
          <p className="text-sm text-gray-600 mb-3">
            To make this page functional with real data, you would need to:
          </p>
          <ol className="text-sm text-gray-600 space-y-2 ml-4">
            <li>1. Create a <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">HealthMetric</code> model in the database to store health readings</li>
            <li>2. Add API endpoints for patients to log vitals (weight, blood pressure, glucose, etc.)</li>
            <li>3. Create a form/modal for patients to input daily health measurements</li>
            <li>4. Integrate with wearable device APIs (Fitbit, Apple Health, Google Fit)</li>
            <li>5. Allow doctors to record vitals during appointments</li>
            <li>6. Fetch and display actual patient health data in these charts</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
