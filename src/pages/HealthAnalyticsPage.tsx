import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";

export default function HealthAnalyticsPage() {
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-foreground">Health Analytics</h1>
        <select className="px-4 py-2 border border-border rounded-lg bg-card text-foreground">
          <option>Last 6 months</option>
          <option>Last year</option>
          <option>All time</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-lg p-6">
          <div className="mb-4">
            <h3 className="font-semibold text-foreground">Blood Pressure</h3>
            <p className="text-sm text-muted-foreground">Systolic / Diastolic (mmHg)</p>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={bloodPressureData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" domain={[0, 140]} />
              <Line type="monotone" dataKey="systolic" stroke="#10b981" strokeWidth={2} dot={true} />
              <Line type="monotone" dataKey="diastolic" stroke="#10b981" strokeWidth={2} dot={true} />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">Current BP</p>
            <p className="text-2xl font-semibold text-primary">120/80</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-6">
          <div className="mb-4">
            <h3 className="font-semibold text-foreground">Blood Glucose</h3>
            <p className="text-sm text-muted-foreground">Fasting glucose level (mg/dL)</p>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={glucoseData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" domain={[0, 140]} />
              <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">Avg Glucose</p>
            <p className="text-2xl font-semibold text-primary">94 mg/dL</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-6">
          <div className="mb-4">
            <h3 className="font-semibold text-foreground">Weight Trend</h3>
            <p className="text-sm text-muted-foreground">Body weight (kg)</p>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={weightData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" domain={[70, 80]} />
              <Line type="monotone" dataKey="weight" stroke="#10b981" strokeWidth={2} dot={true} />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">Current Weight</p>
            <p className="text-2xl font-semibold text-primary">73 kg</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-6">
          <div className="mb-4">
            <h3 className="font-semibold text-foreground">Heart Rate</h3>
            <p className="text-sm text-muted-foreground">Average resting heart rate (bpm)</p>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={heartRateData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" domain={[65, 80]} />
              <Line type="monotone" dataKey="rate" stroke="#10b981" strokeWidth={2} dot={true} />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">Resting HR</p>
            <p className="text-2xl font-semibold text-primary">72 bpm</p>
          </div>
        </div>
      </div>
    </div>
  );
}
