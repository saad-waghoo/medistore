import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  User,
  Clock,
  AlertTriangle,
  Plus,
  FileText,
  Pill,
  X,
  Download,
  Upload,
  Trash2,
  Edit3,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { usePatientRecords } from "../hooks/use-patient-records";
import { usePrescriptions } from "../hooks/use-prescriptions";
import { getPatientById } from "@/lib/api";
import { Button } from "@/doctor_components/ui/button";
import { Badge } from "@/doctor_components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/doctor_components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/doctor_components/ui/dialog";
import { Input } from "@/doctor_components/ui/input";
import { Label } from "@/doctor_components/ui/label";
import { AddPrescriptionDialog } from "../doctor_components/AddPrescriptionDialog";

const PatientDetail = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { records, loading: recordsLoading, error: recordsError, addRecord } = usePatientRecords(patientId, true);
  const { prescriptions, loading: prescriptionsLoading, error: prescriptionsError, addPrescription } = usePrescriptions(patientId);
  
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [patientInfo, setPatientInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recordFormData, setRecordFormData] = useState({
    title: "",
    description: "",
    date: new Date().toISOString().split('T')[0],
    notes: "",
    attachments: []
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [submittingRecord, setSubmittingRecord] = useState(false);

  useEffect(() => {
    const fetchPatientDetails = async () => {
      try {
        const response = await getPatientById(patientId);
        setPatientInfo(response.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPatientDetails();
  }, [patientId]);

  const handleAddPrescription = async (prescriptionData) => {
    try {
      await addPrescription(prescriptionData);
      setShowPrescriptionModal(false);
    } catch (err) {
      console.error('Error adding prescription:', err);
      alert('Failed to add prescription');
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    
    const filePromises = files.map(file => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          resolve({
            filename: event.target.result,
            originalName: file.name,
            fileType: file.type,
            fileSize: file.size
          });
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });

    Promise.all(filePromises).then(processedFiles => {
      setSelectedFiles([...selectedFiles, ...processedFiles]);
      setRecordFormData({
        ...recordFormData,
        attachments: [...recordFormData.attachments, ...processedFiles]
      });
    });
  };

  const removeFile = (index) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    setRecordFormData({
      ...recordFormData,
      attachments: newFiles
    });
  };

  const handleAddRecord = async (e) => {
    e.preventDefault();
    setSubmittingRecord(true);
    
    try {
      await addRecord(recordFormData);
      setShowRecordModal(false);
      setRecordFormData({
        title: "",
        description: "",
        date: new Date().toISOString().split('T')[0],
        notes: "",
        attachments: []
      });
      setSelectedFiles([]);
      alert('Medical record added successfully!');
    } catch (err) {
      console.error('Error adding record:', err);
      alert('Failed to add medical record');
    } finally {
      setSubmittingRecord(false);
    }
  };

  if (loading || recordsLoading || prescriptionsLoading) {
    return <div className="flex items-center justify-center h-screen">Loading patient information...</div>;
  }

  if (error || recordsError || prescriptionsError) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <p className="text-red-500 mb-4">Error: {error || recordsError || prescriptionsError}</p>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </div>
    );
  }

  if (!patientInfo) {
    return (
      <div className="min-h-screen bg-background p-8">
        <p>Patient not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button 
            variant="ghost" 
            onClick={() => navigate("/doctor/patients")}
            className="p-2 hover:bg-white/80 backdrop-blur-sm"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-foreground">{patientInfo.name}</h1>
            <p className="text-muted-foreground mt-1">
              {patientInfo.age} years old - {patientInfo.gender} - Blood type {patientInfo.bloodType}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Patient Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Contact Information */}
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-primary" />
                  <span className="text-sm">{patientInfo.phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-primary" />
                  <span className="text-sm">{patientInfo.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span className="text-sm">{patientInfo.address}</span>
                </div>
              </CardContent>
            </Card>

            {/* Medical Records */}
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Medical Records
                </CardTitle>
                <Button 
                  onClick={() => setShowRecordModal(true)}
                  className="bg-gradient-to-br from-primary to-blue-600"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Add Record
                </Button>
              </CardHeader>
              <CardContent>
                {records.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No medical records yet</p>
                ) : (
                  <div className="space-y-6">
                    {records.map((record) => (
                      <div key={record._id} className="p-6 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border border-blue-200 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-blue-800">{record.title}</h3>
                            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {new Date(record.date).toLocaleDateString()}
                              </div>
                              <span>• {record.provider}</span>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                            {record.status}
                          </Badge>
                        </div>

                        <p className="text-foreground mb-4">{record.description}</p>

                        {record.notes && (
                          <div className="mt-4 p-4 bg-white rounded-lg border border-blue-200">
                            <p className="text-sm font-medium text-gray-700 mb-1">Clinical Notes:</p>
                            <p className="text-sm text-gray-600">{record.notes}</p>
                          </div>
                        )}

                        {record.attachments && record.attachments.length > 0 && (
                          <div className="mt-4 p-4 bg-white rounded-lg border border-blue-200">
                            <p className="text-sm font-medium text-blue-900 mb-2">Attachments:</p>
                            <div className="space-y-2">
                              {record.attachments.map((file, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <FileText className="w-4 h-4 text-blue-600" />
                                  <a
                                    href={file.filename}
                                    download={file.originalName}
                                    className="text-sm text-blue-600 hover:text-blue-800 hover:underline"
                                  >
                                    {file.originalName}
                                  </a>
                                  <span className="text-xs text-gray-500">
                                    ({(file.fileSize / 1024).toFixed(1)} KB)
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Prescriptions & Summary */}
          <div className="space-y-6">
            {/* Medical Summary */}
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  Medical Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Patient Since</p>
                  <p className="font-medium">{new Date(patientInfo.createdAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Active Conditions</p>
                  <div className="space-y-2">
                    {patientInfo.conditions && patientInfo.conditions.length > 0 ? (
                      patientInfo.conditions.map((condition, index) => (
                        <p key={index} className="font-medium">{condition}</p>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500">No conditions recorded</p>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Allergies</p>
                  <div className="space-y-2">
                    {patientInfo.allergens && patientInfo.allergens.length > 0 ? (
                      patientInfo.allergens.map((allergy, index) => (
                        <p key={index} className="font-medium text-red-600">{allergy}</p>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500">No known allergies</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Prescriptions */}
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Pill className="h-5 w-5 text-primary" />
                  Active Prescriptions
                </CardTitle>
                <Button 
                  size="sm" 
                  onClick={() => setShowPrescriptionModal(true)}
                  className="h-8 w-8 p-0 bg-gradient-to-br from-primary to-blue-600"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {prescriptions.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">No prescriptions yet</p>
                ) : (
                  prescriptions.map((prescription) => (
                    <div key={prescription._id} className="p-3 bg-green-50 rounded-lg border border-green-200">
                      <p className="font-medium text-green-800">{prescription.medication}</p>
                      <p className="text-sm text-green-600">{prescription.dosage}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Since {new Date(prescription.startDate).toLocaleDateString()}
                        {prescription.duration && ` • ${prescription.duration}`}
                      </p>
                      {prescription.notes && (
                        <p className="text-xs text-green-700 mt-1">{prescription.notes}</p>
                      )}
                      <Badge variant="outline" className="mt-2 bg-green-100 text-green-800 border-green-300">
                        {prescription.status}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Add Prescription Dialog */}
      <AddPrescriptionDialog
        open={showPrescriptionModal}
        onOpenChange={setShowPrescriptionModal}
        onSubmit={handleAddPrescription}
        patientName={patientInfo?.name}
      />

      {/* Add Medical Record Dialog */}
      {showRecordModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Add Medical Record</h2>
              <button
                onClick={() => setShowRecordModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddRecord} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title <span className="text-red-500">*</span>
                </label>
                <Input
                  type="text"
                  required
                  value={recordFormData.title}
                  onChange={(e) => setRecordFormData({ ...recordFormData, title: e.target.value })}
                  placeholder="e.g., Annual Checkup, Lab Results, Diagnosis"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date <span className="text-red-500">*</span>
                </label>
                <Input
                  type="date"
                  required
                  value={recordFormData.date}
                  onChange={(e) => setRecordFormData({ ...recordFormData, date: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  value={recordFormData.description}
                  onChange={(e) => setRecordFormData({ ...recordFormData, description: e.target.value })}
                  placeholder="Detailed description of the medical record..."
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes (Optional)
                </label>
                <textarea
                  value={recordFormData.notes}
                  onChange={(e) => setRecordFormData({ ...recordFormData, notes: e.target.value })}
                  placeholder="Any additional clinical notes or observations..."
                  rows="3"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Attachments (Optional)
                </label>
                <div className="space-y-2">
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    onChange={handleFileChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500">
                    Accepted formats: PDF, JPG, PNG, DOC, DOCX (Max 5MB per file)
                  </p>
                  
                  {selectedFiles.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <p className="text-sm font-medium text-gray-700">Selected Files:</p>
                      {selectedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded-lg">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-gray-500" />
                            <span className="text-sm text-gray-700">{file.originalName}</span>
                            <span className="text-xs text-gray-500">
                              ({(file.fileSize / 1024).toFixed(1)} KB)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFile(index)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  type="submit"
                  disabled={submittingRecord}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-xl disabled:opacity-50"
                >
                  {submittingRecord ? 'Adding...' : 'Add Record'}
                </Button>
                <Button
                  type="button"
                  onClick={() => setShowRecordModal(false)}
                  className="flex-1 bg-gray-500 hover:bg-gray-600 text-white"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientDetail;