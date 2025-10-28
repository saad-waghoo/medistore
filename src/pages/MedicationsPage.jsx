import { Badge } from "@/components/Badge";
import { Clock, Pill, Calendar, User } from "lucide-react";

export default function MedicationsPage() {
  const currentMedications = [
    {
      id: 1,
      name: "Ibuprofen",
      dosage: "400mg",
      frequency: "Once daily",
      prescribedBy: "Dr Krish Dhameja on 01/15/2024",
      purpose: "For back pain",
      status: "ACTIVE",
    },
    {
      id: 2,
      name: "ala-tet capsule",
      dosage: "400mg",
      frequency: "2 times a day",
      prescribedBy: "Dr Luke Dsilva on 04/15/2024",
      purpose: "For:bacterial infection",
      status: "ACTIVE",
    },
    {
      id: 3,
      name: "Amoxicillin",
      dosage: "400mg",
      frequency: "Once daily",
      prescribedBy: "Dr Saarthakk Suri on 03/10/2024",
      purpose: "For: bacterial infection",
      status: "ACTIVE",
    },
  ];

  const pastMedications = [
    {
      id: 1,
      name: "Vitamin D3",
      dosage: "600 IU",
      frequency: "Once daily",
      prescribedBy: "Dr Saarthakk Suri on 03/10/2024",
      duration: "03/10/2024 - 15/10/2024",
      status: "COMPLETED",
    },
    {
      id: 2,
      name: "Paracetamol",
      dosage: "600mg",
      frequency: "Twice daily",
      prescribedBy: "Dr Hriday Doshi on 20/02/2024",
      duration: "20/02/2024 - 27/02/2024",
      status: "COMPLETED",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              Medications
            </h1>
            <p className="text-gray-600 mt-2">Manage your current and past medications</p>
          </div>
        </div>

        {/* Current Medications Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-3 h-8 bg-green-500 rounded-full"></div>
              <div className="flex items-center gap-2">
                <Pill className="w-5 h-5 text-green-600" />
                <h2 className="text-2xl font-semibold text-gray-900">Current Medications</h2>
              </div>
              <span className="bg-green-100 text-green-800 text-sm font-medium px-3 py-1 rounded-full">
                {currentMedications.length} active
              </span>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {currentMedications.map((med) => (
              <div key={med.id} className="p-6 hover:bg-gray-50 transition-all duration-200 group">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-sm">
                        <Pill className="w-6 h-6 text-white" />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
                          <h3 className="text-xl font-semibold text-gray-900 group-hover:text-green-600 transition-colors">
                            {med.name}
                          </h3>
                          <div className="flex gap-2">
                            <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium border border-blue-200">
                              {med.dosage}
                            </div>
                            <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium border border-green-200">
                              {med.status}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-gray-600 mb-3">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-gray-500" />
                            <span className="text-sm font-medium">{med.frequency}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-500" />
                            <span className="text-sm font-medium">{med.prescribedBy}</span>
                          </div>
                        </div>

                        <p className="text-gray-700 font-medium">{med.purpose}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Past Medications Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-3 h-8 bg-gray-400 rounded-full"></div>
              <div className="flex items-center gap-2">
                <Pill className="w-5 h-5 text-gray-600" />
                <h2 className="text-2xl font-semibold text-gray-900">Past Medications</h2>
              </div>
              <span className="bg-gray-100 text-gray-800 text-sm font-medium px-3 py-1 rounded-full">
                {pastMedications.length} completed
              </span>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {pastMedications.map((med) => (
              <div key={med.id} className="p-6 hover:bg-gray-50 transition-all duration-200 group">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-gray-400 to-gray-600 rounded-2xl flex items-center justify-center shadow-sm">
                        <Pill className="w-6 h-6 text-white" />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
                          <h3 className="text-xl font-semibold text-gray-900 group-hover:text-gray-700 transition-colors">
                            {med.name}
                          </h3>
                          <div className="flex gap-2">
                            <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium border border-blue-200">
                              {med.dosage}
                            </div>
                            <div className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm font-medium border border-gray-200">
                              {med.status}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-gray-600 mb-3">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-gray-500" />
                            <span className="text-sm font-medium">{med.frequency}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-500" />
                            <span className="text-sm font-medium">{med.prescribedBy}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar className="w-4 h-4 text-gray-500" />
                          <span className="text-sm font-medium">{med.duration}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Empty State (for when no medications) */}
        {currentMedications.length === 0 && pastMedications.length === 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Pill className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No medications found</h3>
            <p className="text-gray-600">Your medications will appear here once prescribed</p>
          </div>
        )}
      </div>
    </div>
  );
}