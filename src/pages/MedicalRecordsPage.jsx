import { Badge } from "@/components/Badge";
import { Calendar, Download, FileText, User, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function MedicalRecordsPage() {
  const records = [
    {
      id: 1,
      title: "Annual Physical",
      date: "3/15/2024",
      provider: "Krish Rao",
      description: "Normal physical examination. Blood pressure slightly elevated.",
      documents: ["Physical Exam Report", "Lab Results"],
      status: "Complete",
    },
    {
      id: 2,
      title: "Follow-up Visit",
      date: "2/8/2024",
      provider: "James Ross",
      description: "Blood sugar levels improved. Continue current medication.",
      documents: ["Visit Notes", "Prescription"],
      status: "Complete",
    },
    {
      id: 3,
      title: "Emergency Visit",
      date: "1/22/2024",
      provider: "Saad Waghoo",
      description: "Treated for minor allergic reaction. Prescribed antihistamine.",
      documents: ["ER Report", "Discharge Instructions"],
      status: "Complete",
    },
    {
      id: 4,
      title: "Lab Work",
      date: "1/10/2024",
      provider: "Anita Patel",
      description: "HbA1c levels at 7.2%. Continue monitoring blood glucose.",
      documents: ["Lab Results", "Test Report"],
      status: "Complete",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              Medical Records
            </h1>
            <p className="text-gray-600 mt-2">Your complete medical history and documents</p>
          </div>
          <Button className="bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium px-6 py-2 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
            <Plus className="w-5 h-5 mr-2" />
            Add New Record
          </Button>
        </div>

        {/* Records List */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-3 h-8 bg-[#14b8a6] rounded-full"></div>
              <h2 className="text-2xl font-semibold text-gray-900">Medical Records</h2>
              <span className="bg-[#14b8a6] text-white text-sm font-medium px-3 py-1 rounded-full">
                {records.length} records
              </span>
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {records.map((record) => (
              <div key={record.id} className="p-6 hover:bg-gray-50 transition-all duration-200 group">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  {/* Record Info */}
                  <div className="flex-1">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-[#14b8a6] to-emerald-500 rounded-2xl flex items-center justify-center shadow-sm">
                        <FileText className="w-6 h-6 text-white" />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
                          <h3 className="text-xl font-semibold text-gray-900 group-hover:text-[#14b8a6] transition-colors">
                            {record.title}
                          </h3>
                          <div className="inline-flex items-center gap-1 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium border border-green-200">
                            <span className="text-xs">✅</span>
                            {record.status}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4 text-gray-600 mb-3">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-500" />
                            <span className="text-sm font-medium">{record.date}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-500" />
                            <span className="text-sm font-medium">Dr. {record.provider}</span>
                          </div>
                        </div>

                        <p className="text-gray-700 mb-4 leading-relaxed">{record.description}</p>

                        {/* Documents */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                          <span className="text-sm font-medium text-gray-900">Documents:</span>
                          <div className="flex flex-wrap gap-2">
                            {record.documents.map((doc, idx) => (
                              <button
                                key={idx}
                                className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1 rounded-lg text-sm font-medium transition-all duration-200 border border-blue-200 hover:shadow-sm"
                              >
                                <FileText className="w-3 h-3" />
                                {doc}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2 lg:items-end">
                    <Button 
                      className="bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium px-4 py-2 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download All
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Empty State (for when no records) */}
        {records.length === 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No medical records yet</h3>
            <p className="text-gray-600 mb-6">Your medical records will appear here after your first visit</p>
            <Button className="bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium px-6 py-2 rounded-xl">
              <Plus className="w-5 h-5 mr-2" />
              Add First Record
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}