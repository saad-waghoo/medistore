import { Badge } from "@/components/Badge";
import { Calendar, Download, FileText, User, Plus, X, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export default function MedicalRecordsPage() {
  const [records, setRecords] = useState([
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
  ]);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newRecord, setNewRecord] = useState({
    title: "",
    description: "",
    date: new Date().toISOString().split('T')[0],
    provider: "",
    file: null
  });
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        alert('Please select a valid file type (JPEG, PNG, JPG, or PDF)');
        return;
      }
      
      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size should be less than 5MB');
        return;
      }

      setNewRecord(prev => ({
        ...prev,
        file: file,
        title: file.name.split('.')[0] || prev.title
      }));
    }
  };

  const handleUpload = async () => {
    if (!newRecord.file) {
      alert('Please select a file to upload');
      return;
    }

    if (!newRecord.title.trim()) {
      alert('Please enter a title for the record');
      return;
    }

    setUploading(true);

    try {
      // Simulate file upload process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Create new record
      const newRecordEntry = {
        id: records.length + 1,
        title: newRecord.title,
        date: new Date().toLocaleDateString(),
        provider: newRecord.provider || "Self-Uploaded",
        description: newRecord.description || "Patient uploaded document",
        documents: [newRecord.file.name],
        status: "Complete"
      };

      // Add to records
      setRecords(prev => [newRecordEntry, ...prev]);
      
      // Reset form and close modal
      setNewRecord({
        title: "",
        description: "",
        date: new Date().toISOString().split('T')[0],
        provider: "",
        file: null
      });
      setShowUploadModal(false);
      
      alert('Record uploaded successfully!');
      
    } catch (error) {
      alert('Failed to upload record. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const removeSelectedFile = () => {
    setNewRecord(prev => ({ ...prev, file: null }));
  };

  const handleDeleteRecord = async (recordId) => {
    if (!confirm('Are you sure you want to delete this medical record? This action cannot be undone.')) {
      return;
    }

    setDeletingId(recordId);

    try {
      // Simulate delete process
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Remove record from state
      setRecords(prev => prev.filter(record => record.id !== recordId));
      
      alert('Record deleted successfully!');
      
    } catch (error) {
      alert('Failed to delete record. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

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
          <Button 
            onClick={() => setShowUploadModal(true)}
            className="bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium px-6 py-2 rounded-xl shadow-sm hover:shadow-md transition-all duration-200"
          >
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
                    <Button 
                      onClick={() => handleDeleteRecord(record.id)}
                      disabled={deletingId === record.id}
                      variant="outline"
                      className="text-red-600 border-red-200 hover:bg-red-600 hover:text-white transition-all duration-200 rounded-xl px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {deletingId === record.id ? (
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                          Deleting...
                        </div>
                      ) : (
                        <>
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Empty State */}
        {records.length === 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No medical records yet</h3>
            <p className="text-gray-600 mb-6">Your medical records will appear here after your first visit</p>
            <Button 
              onClick={() => setShowUploadModal(true)}
              className="bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium px-6 py-2 rounded-xl"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add First Record
            </Button>
          </div>
        )}

        {/* Upload Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-gray-900">Upload Medical Record</h3>
                <button 
                  onClick={() => setShowUploadModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                {/* File Upload Area */}
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-[#14b8a6] transition-colors">
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handleFileSelect}
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600 mb-2">
                      {newRecord.file ? newRecord.file.name : 'Click to upload file'}
                    </p>
                    <p className="text-sm text-gray-500">
                      Supported formats: JPG, PNG, PDF (Max 5MB)
                    </p>
                  </label>
                  
                  {newRecord.file && (
                    <div className="mt-3 flex items-center justify-between bg-green-50 text-green-700 px-3 py-2 rounded-lg">
                      <span className="text-sm truncate flex-1">{newRecord.file.name}</span>
                      <button 
                        onClick={removeSelectedFile}
                        className="text-green-600 hover:text-green-800 ml-2"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Record Details */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Record Title
                    </label>
                    <input
                      type="text"
                      value={newRecord.title}
                      onChange={(e) => setNewRecord(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="e.g., Lab Results, Prescription"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description (Optional)
                    </label>
                    <textarea
                      value={newRecord.description}
                      onChange={(e) => setNewRecord(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="Brief description of this record"
                      rows="3"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Provider (Optional)
                    </label>
                    <input
                      type="text"
                      value={newRecord.provider}
                      onChange={(e) => setNewRecord(prev => ({ ...prev, provider: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14b8a6] focus:border-transparent"
                      placeholder="e.g., Dr. Smith"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setShowUploadModal(false)}
                    className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleUpload}
                    disabled={uploading || !newRecord.file}
                    className="flex-1 bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Uploading...
                      </div>
                    ) : (
                      'Upload Record'
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}