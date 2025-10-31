import { ArrowLeft, Mail, Phone, MapPin, Calendar, User, Clock, AlertTriangle, Plus, FileText, Pill, X, Download, Trash2, Upload } from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/admin_components/ui/button";
import { Badge } from "@/admin_components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/admin_components/ui/card";
import { useState, useEffect } from "react";

// Modal Components
const AddPrescriptionModal = ({ isOpen, onClose, onAddPrescription, patientName }) => {
  const [formData, setFormData] = useState({
    medication: "",
    dosage: "",
    duration: "",
    notes: "",
    startDate: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.medication || !formData.dosage) {
      alert("Please fill in required fields");
      return;
    }

    const newPrescription = {
      id: Date.now(),
      medication: formData.medication,
      dosage: formData.dosage,
      duration: formData.duration,
      notes: formData.notes,
      startDate: formData.startDate,
      status: "Active"
    };

    onAddPrescription(newPrescription);
    setFormData({
      medication: "",
      dosage: "",
      duration: "",
      notes: "",
      startDate: new Date().toISOString().split('T')[0]
    });
    onClose();
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-foreground">Prescriptions</h2>
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <h3 className="text-lg font-semibold text-primary mb-6">Add New Prescription</h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Patient Name</label>
              <input 
                type="text" 
                className="w-full p-3 border border-border rounded-lg bg-background"
                value={patientName}
                disabled
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Medicine Name *</label>
                <input 
                  type="text" 
                  className="w-full p-3 border border-border rounded-lg bg-background"
                  placeholder="Enter medicine name"
                  value={formData.medication}
                  onChange={(e) => handleChange("medication", e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Dosage *</label>
                <input 
                  type="text" 
                  className="w-full p-3 border border-border rounded-lg bg-background"
                  placeholder="e.g., 500mg"
                  value={formData.dosage}
                  onChange={(e) => handleChange("dosage", e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Duration</label>
                <input 
                  type="text" 
                  className="w-full p-3 border border-border rounded-lg bg-background"
                  placeholder="e.g., 7 days"
                  value={formData.duration}
                  onChange={(e) => handleChange("duration", e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Start Date</label>
                <input 
                  type="date" 
                  className="w-full p-3 border border-border rounded-lg bg-background"
                  value={formData.startDate}
                  onChange={(e) => handleChange("startDate", e.target.value)}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Notes (Optional)</label>
              <textarea 
                className="w-full p-3 border border-border rounded-lg bg-background min-h-[100px]"
                placeholder="Additional instructions or notes"
                value={formData.notes}
                onChange={(e) => handleChange("notes", e.target.value)}
              />
            </div>
          
            <div className="h-px bg-border my-6" />
          
            <div className="flex gap-3">
              <Button 
                type="button"
                variant="outline" 
                className="flex-1 py-3"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                className="flex-1 py-3 bg-gradient-to-br from-primary to-blue-600"
              >
                Save Prescription
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const AddNoteModal = ({ isOpen, onClose, onAddNote }) => {
  const [formData, setFormData] = useState({
    title: "",
    date: new Date().toISOString().split('T')[0],
    content: ""
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.content) {
      alert("Please fill in required fields");
      return;
    }

    const newNote = {
      id: Date.now(),
      title: formData.title,
      date: new Date(formData.date).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      }),
      content: formData.content,
      doctor: "Dr. Tushar Maniar"
    };

    onAddNote(newNote);
    setFormData({
      title: "",
      date: new Date().toISOString().split('T')[0],
      content: ""
    });
    onClose();
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-foreground">Add Clinical Note</h2>
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Title *</label>
                <input 
                  type="text" 
                  className="w-full p-3 border border-border rounded-lg bg-background"
                  placeholder="Enter note title"
                  value={formData.title}
                  onChange={(e) => handleChange("title", e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Date *</label>
                <input 
                  type="date" 
                  className="w-full p-3 border border-border rounded-lg bg-background"
                  value={formData.date}
                  onChange={(e) => handleChange("date", e.target.value)}
                  required
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Clinical Notes *</label>
              <textarea 
                className="w-full p-3 border border-border rounded-lg bg-background min-h-[200px]"
                placeholder="Enter detailed clinical notes, observations, and recommendations..."
                value={formData.content}
                onChange={(e) => handleChange("content", e.target.value)}
                required
              />
            </div>
          
            <div className="h-px bg-border my-6" />
          
            <div className="flex gap-3">
              <Button 
                type="button"
                variant="outline" 
                className="flex-1 py-3"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                className="flex-1 py-3 bg-gradient-to-br from-primary to-blue-600"
              >
                Save Note
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const AddRecordModal = ({ isOpen, onClose, onAddRecord }) => {
  const [formData, setFormData] = useState({
    title: "",
    date: new Date().toISOString().split('T')[0],
    provider: "",
    description: "",
  });
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || files.length === 0) {
      alert("Please fill in required fields and upload at least one file");
      return;
    }

    setUploading(true);

    try {
      // Simulate file upload - replace with actual API call
      const uploadedDocuments = await Promise.all(
        files.map(async (file) => {
          // In real implementation, you would upload to your backend here
          // const formData = new FormData();
          // formData.append('file', file);
          // const response = await fetch('/api/upload', { method: 'POST', body: formData });
          // const result = await response.json();
          
          // Simulate upload delay
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          return {
            name: file.name,
            url: URL.createObjectURL(file), // Temporary URL for demo
            type: file.type,
            size: file.size,
            uploadedAt: new Date().toISOString()
          };
        })
      );

      const newRecord = {
        id: Date.now(),
        title: formData.title,
        date: new Date(formData.date).toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' }),
        provider: formData.provider || "Admin",
        description: formData.description,
        documents: uploadedDocuments,
        status: "Complete",
      };

      onAddRecord(newRecord);
      setFormData({
        title: "",
        date: new Date().toISOString().split('T')[0],
        provider: "",
        description: "",
      });
      setFiles([]);
      onClose();
    } catch (error) {
      alert("Failed to upload files. Please try again.");
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileUpload = (event) => {
    const selectedFiles = Array.from(event.target.files);
    
    // Validate file types and size
    const validFiles = selectedFiles.filter(file => {
      const isValidType = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'].includes(file.type);
      const isValidSize = file.size <= 5 * 1024 * 1024; // 5MB limit
      
      if (!isValidType) {
        alert(`File ${file.name} is not a supported format. Please upload PDF, JPG, or PNG files.`);
        return false;
      }
      
      if (!isValidSize) {
        alert(`File ${file.name} is too large. Maximum size is 5MB.`);
        return false;
      }
      
      return true;
    });
    
    setFiles(prev => [...prev, ...validFiles]);
  };

  const handleFileRemove = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (file) => {
    if (file.type === 'application/pdf') return '📄';
    if (file.type.startsWith('image/')) return '🖼️';
    return '📎';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-foreground">Upload Medical Record</h2>
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Record Title *</label>
              <input 
                type="text" 
                className="w-full p-3 border border-border rounded-lg bg-background"
                placeholder="e.g., Lab Results, Prescription"
                value={formData.title}
                onChange={(e) => handleChange("title", e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Date *</label>
                <input 
                  type="date" 
                  className="w-full p-3 border border-border rounded-lg bg-background"
                  value={formData.date}
                  onChange={(e) => handleChange("date", e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Provider (Optional)</label>
                <input 
                  type="text" 
                  className="w-full p-3 border border-border rounded-lg bg-background"
                  placeholder="e.g., Dr. Smith"
                  value={formData.provider}
                  onChange={(e) => handleChange("provider", e.target.value)}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Description (Optional)</label>
              <textarea 
                className="w-full p-3 border border-border rounded-lg bg-background min-h-[100px]"
                placeholder="Brief description of this record"
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Upload Documents *
                <span className="text-sm text-muted-foreground ml-2">
                  Supported formats: PDF, JPG, PNG (Max 5MB each)
                </span>
              </label>
              
              <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer flex flex-col items-center justify-center space-y-2"
                >
                  <Upload className="h-8 w-8 text-muted-foreground" />
                  <div>
                    <span className="text-primary font-medium">Click to upload</span>
                    <span className="text-muted-foreground"> or drag and drop</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    PDF, JPG, PNG up to 5MB
                  </p>
                </label>
              </div>

              {/* Uploaded files list */}
              {files.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium text-foreground">Selected files:</p>
                  {files.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{getFileIcon(file)}</span>
                        <div>
                          <p className="text-sm font-medium">{file.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleFileRemove(index)}
                        className="h-6 w-6 p-0 text-red-500"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          
            <div className="h-px bg-border my-6" />
          
            <div className="flex gap-3">
              <Button 
                type="button"
                variant="outline" 
                className="flex-1 py-3"
                onClick={onClose}
                disabled={uploading}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                className="flex-1 py-3 bg-gradient-to-br from-primary to-blue-600"
                disabled={uploading}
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
          </form>
        </div>
      </div>
    </div>
  );
};

const PatientDetail = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);

  // Load patient data from localStorage
  useEffect(() => {
    const loadPatientData = () => {
      try {
        const patientData = JSON.parse(localStorage.getItem('patientData')) || {};
        const foundPatient = patientData[patientId];
        
        if (foundPatient) {
          setPatient(foundPatient);
        } else {
          // If patient not found in localStorage, check if it's one of the initial patients
          const initialPatientData = {
            "ruhan-naik": {
              name: "Ruhan Naik",
              age: 20,
              gender: "Male",
              bloodType: "B+",
              phone: "+91 7738284087",
              email: "ruhannaik@gmail.com",
              address: "B1302 Runwal Elegante, Lokhandwala",
              lastVisit: "March 14th, 2025",
              nextAppointment: "April 15th, 2025",
              activeConditions: ["Hypothyroid", "Type 2 diabetes"],
              allergies: ["Penicillin", "Cashews"],
              emergencyContact: {
                primary: "+91 9876543210",
                primaryRelationship: "Father",
                backup: "+91 9123456789"
              },
              medicalSummary: {
                patientSince: "January 2023",
                totalVisits: 12,
                lastUpdated: "March 14, 2025"
              },
              prescriptions: [
                {
                  id: 1,
                  medication: "Metformin 500mg",
                  dosage: "Twice daily",
                  startDate: "Jan 15, 2024",
                  status: "Active"
                },
                {
                  id: 2,
                  medication: "Levothyroxine 50mcg",
                  dosage: "Once daily",
                  startDate: "Mar 1, 2024",
                  status: "Active"
                }
              ],
              clinicalNotes: [
                {
                  id: 1,
                  date: "March 14, 2025",
                  title: "Regular Checkup",
                  content: "Patient shows good progress with current medication. Blood sugar levels are stable. Continue with prescribed dosage and monitor thyroid levels.",
                  doctor: "Dr. Tushar Maniar"
                },
                {
                  id: 2,
                  date: "February 10, 2025",
                  title: "Follow-up Consultation",
                  content: "Adjusted Levothyroxine dosage after latest blood work. Patient reported improved energy levels.",
                  doctor: "Dr. Tushar Maniar"
                }
              ],
              medicalRecords: [
                {
                  id: 1,
                  title: "Annual Physical",
                  date: "3/15/2024",
                  provider: "Krish Rao",
                  description: "Normal physical examination. Blood pressure slightly elevated.",
                  documents: [
                    { name: "Physical Exam Report.pdf", url: "/documents/physical-report.pdf", type: "pdf" },
                    { name: "Lab Results.pdf", url: "/documents/lab-results.pdf", type: "pdf" }
                  ],
                  status: "Complete",
                },
                {
                  id: 2,
                  title: "Follow-up Visit",
                  date: "2/8/2024",
                  provider: "James Ross",
                  description: "Blood sugar levels improved. Continue current medication.",
                  documents: [
                    { name: "Visit Notes.pdf", url: "/documents/visit-notes.pdf", type: "pdf" },
                    { name: "Prescription.pdf", url: "/documents/prescription.pdf", type: "pdf" }
                  ],
                  status: "Complete",
                }
              ]
            },
            "shreya-sawant": {
              name: "Shreya Sawant",
              age: 34,
              gender: "Female",
              bloodType: "A+",
              phone: "+91 9876543210",
              email: "shreya.sawant@gmail.com",
              address: "Apartment 204, Palm Heights, Andheri",
              lastVisit: "September 28th, 2025",
              nextAppointment: "October 28th, 2025",
              activeConditions: ["Hypertension"],
              allergies: ["Sulfa drugs"],
              emergencyContact: {
                primary: "+91 9876543211",
                primaryRelationship: "Husband",
                backup: "+91 9123456790"
              },
              medicalSummary: {
                patientSince: "March 2024",
                totalVisits: 6,
                lastUpdated: "September 28, 2025"
              },
              prescriptions: [
                {
                  id: 1,
                  medication: "Lisinopril 10mg",
                  dosage: "Once daily",
                  startDate: "Mar 20, 2024",
                  status: "Active"
                }
              ],
              clinicalNotes: [
                {
                  id: 1,
                  date: "September 28, 2025",
                  title: "Blood Pressure Review",
                  content: "BP readings show improvement. Patient advised to continue medication and maintain low-sodium diet.",
                  doctor: "Dr. Tushar Maniar"
                }
              ],
              medicalRecords: [
                {
                  id: 1,
                  title: "Blood Pressure Check",
                  date: "9/28/2025",
                  provider: "Tushar Maniar",
                  description: "BP readings show improvement. Patient advised to continue medication.",
                  documents: [
                    { name: "BP Report.pdf", url: "/documents/bp-report.pdf", type: "pdf" },
                    { name: "Prescription.pdf", url: "/documents/prescription-2.pdf", type: "pdf" }
                  ],
                  status: "Complete",
                }
              ]
            }
          };

          if (initialPatientData[patientId]) {
            setPatient(initialPatientData[patientId]);
            // Save to localStorage for future use
            patientData[patientId] = initialPatientData[patientId];
            localStorage.setItem('patientData', JSON.stringify(patientData));
          }
        }
      } catch (error) {
        console.error("Error loading patient data:", error);
      }
    };

    loadPatientData();
  }, [patientId]);

  const handleAddPrescription = (newPrescription) => {
    const updatedPatient = {
      ...patient,
      prescriptions: [...patient.prescriptions, newPrescription]
    };
    
    setPatient(updatedPatient);
    
    // Update localStorage
    const patientData = JSON.parse(localStorage.getItem('patientData')) || {};
    patientData[patientId] = updatedPatient;
    localStorage.setItem('patientData', JSON.stringify(patientData));
  };

  const handleAddNote = (newNote) => {
    const updatedPatient = {
      ...patient,
      clinicalNotes: [newNote, ...patient.clinicalNotes]
    };
    
    setPatient(updatedPatient);
    
    // Update localStorage
    const patientData = JSON.parse(localStorage.getItem('patientData')) || {};
    patientData[patientId] = updatedPatient;
    localStorage.setItem('patientData', JSON.stringify(patientData));
  };

  const handleAddRecord = (newRecord) => {
    const updatedPatient = {
      ...patient,
      medicalRecords: [newRecord, ...patient.medicalRecords]
    };
    
    setPatient(updatedPatient);
    
    // Update localStorage
    const patientData = JSON.parse(localStorage.getItem('patientData')) || {};
    patientData[patientId] = updatedPatient;
    localStorage.setItem('patientData', JSON.stringify(patientData));
  };

  const handleRemovePrescription = (prescriptionId) => {
    if (window.confirm("Are you sure you want to remove this prescription?")) {
      const updatedPatient = {
        ...patient,
        prescriptions: patient.prescriptions.filter(p => p.id !== prescriptionId)
      };
      
      setPatient(updatedPatient);
      
      // Update localStorage
      const patientData = JSON.parse(localStorage.getItem('patientData')) || {};
      patientData[patientId] = updatedPatient;
      localStorage.setItem('patientData', JSON.stringify(patientData));
    }
  };

  const handleRemoveNote = (noteId) => {
    if (window.confirm("Are you sure you want to remove this note?")) {
      const updatedPatient = {
        ...patient,
        clinicalNotes: patient.clinicalNotes.filter(n => n.id !== noteId)
      };
      
      setPatient(updatedPatient);
      
      // Update localStorage
      const patientData = JSON.parse(localStorage.getItem('patientData')) || {};
      patientData[patientId] = updatedPatient;
      localStorage.setItem('patientData', JSON.stringify(patientData));
    }
  };

  const handleRemoveRecord = (recordId) => {
    if (window.confirm("Are you sure you want to remove this medical record?")) {
      const updatedPatient = {
        ...patient,
        medicalRecords: patient.medicalRecords.filter(r => r.id !== recordId)
      };
      
      setPatient(updatedPatient);
      
      // Update localStorage
      const patientData = JSON.parse(localStorage.getItem('patientData')) || {};
      patientData[patientId] = updatedPatient;
      localStorage.setItem('patientData', JSON.stringify(patientData));
    }
  };

  const handleDownloadDocument = (document) => {
    // In real implementation, this would download from your backend
    // For demo, we'll create a temporary download link
    const link = document.createElement('a');
    link.href = document.url;
    link.download = document.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!patient) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="flex items-center gap-4 mb-8">
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 p-3 hover:bg-white/80 backdrop-blur-sm border border-transparent hover:border-border/50 transition-all"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="text-sm font-medium">Go Back</span>
          </Button>
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-foreground">Patient Not Found</h1>
          </div>
        </div>
        <Card className="p-8 text-center">
          <p className="text-lg text-muted-foreground">The patient you're looking for doesn't exist.</p>
          <Button onClick={() => navigate(-1)} className="mt-4">
            Go Back
          </Button>
        </Card>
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
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 p-3 hover:bg-white/80 backdrop-blur-sm border border-transparent hover:border-border/50 transition-all"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="text-sm font-medium">Go Back</span>
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl lg:text-4xl font-bold text-foreground">{patient.name}</h1>
            <p className="text-muted-foreground mt-1">
              {patient.age} years old - {patient.gender} - Blood type {patient.bloodType}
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
                  <span className="text-sm">{patient.phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-primary" />
                  <span className="text-sm">{patient.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span className="text-sm">{patient.address}</span>
                </div>
              </CardContent>
            </Card>

            <div className="h-px bg-border/50" />

            {/* Last Visit */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-foreground">Last Visit</h2>
              <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <Calendar className="h-5 w-5 text-primary" />
                    <span className="text-lg font-semibold">{patient.lastVisit}</span>
                  </div>
                  <p className="text-muted-foreground">Next appointment scheduled</p>
                  <p className="text-lg font-medium text-primary">{patient.nextAppointment}</p>
                </CardContent>
              </Card>
            </div>

            <div className="h-px bg-border/50" />

            {/* Active Conditions */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-foreground">Active Conditions</h2>
              <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
                <CardContent className="p-6">
                  <div className="space-y-3">
                    {patient.activeConditions && patient.activeConditions.map((condition, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span>{condition}</span>
                      </div>
                    ))}
                    {(!patient.activeConditions || patient.activeConditions.length === 0) && (
                      <p className="text-muted-foreground">No active conditions recorded</p>
                    )}
                  </div>
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-800 font-medium">
                      {patient.activeConditions ? patient.activeConditions.length : 0} active conditions
                    </p>
                    <p className="text-sm text-blue-600">Regular monitoring required</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="h-px bg-border/50" />

            {/* Medical Records Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-foreground">Medical Records</h2>
                <Button 
                  onClick={() => setShowRecordModal(true)}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Add Record
                </Button>
              </div>
              <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
                <CardContent className="p-6">
                  {patient.medicalRecords && patient.medicalRecords.length > 0 ? (
                    <div className="space-y-6">
                      {patient.medicalRecords.map((record) => (
                        <div key={record.id} className="p-6 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border border-blue-200 hover:shadow-md transition-shadow relative group">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="absolute -top-2 -right-2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-red-100 hover:bg-red-200 text-red-600"
                            onClick={() => handleRemoveRecord(record.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                          
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h3 className="text-lg font-semibold text-blue-800">{record.title}</h3>
                              <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  {record.date}
                                </div>
                                <span>• Dr. {record.provider}</span>
                              </div>
                            </div>
                            <Badge variant="completed" className="bg-green-100 text-green-800 border-green-200">
                              {record.status}
                            </Badge>
                          </div>

                          <p className="text-foreground mb-4">{record.description}</p>

                          <div className="flex justify-between items-center">
                            <div className="flex gap-3">
                              <span className="text-sm text-muted-foreground">Documents:</span>
                              {record.documents.map((doc, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => handleDownloadDocument(doc)}
                                  className="text-sm text-primary hover:underline font-medium flex items-center gap-1"
                                >
                                  {doc.type === 'application/pdf' ? '📄' : '🖼️'}
                                  {doc.name}
                                </button>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <Button variant="ghost" size="sm" className="text-foreground">
                                <Download className="w-4 h-4 mr-2" />
                                Download All
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No medical records yet</p>
                      <Button 
                        onClick={() => setShowRecordModal(true)}
                        variant="outline"
                        className="mt-4"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Add First Record
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="h-px bg-border/50" />

            {/* Prescriptions Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-foreground">Prescriptions</h2>
                <Button 
                  onClick={() => setShowPrescriptionModal(true)}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Prescription
                </Button>
              </div>
              <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
                <CardContent className="p-6">
                  {patient.prescriptions && patient.prescriptions.length > 0 ? (
                    <div className="space-y-4">
                      {patient.prescriptions.map((prescription) => (
                        <div key={prescription.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <Pill className="h-4 w-4 text-primary" />
                              <span className="font-semibold">{prescription.medication}</span>
                              <Badge variant="outline" className="ml-2">
                                {prescription.status}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">Dosage: {prescription.dosage}</p>
                            <p className="text-sm text-muted-foreground">Started: {prescription.startDate}</p>
                            {prescription.duration && (
                              <p className="text-sm text-muted-foreground">Duration: {prescription.duration}</p>
                            )}
                            {prescription.notes && (
                              <p className="text-sm text-muted-foreground mt-2">Notes: {prescription.notes}</p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemovePrescription(prescription.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Pill className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No prescriptions yet</p>
                      <Button 
                        onClick={() => setShowPrescriptionModal(true)}
                        variant="outline"
                        className="mt-4"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add First Prescription
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="h-px bg-border/50" />

            {/* Clinical Notes Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-foreground">Clinical Notes</h2>
                <Button 
                  onClick={() => setShowNoteModal(true)}
                  className="bg-primary hover:bg-primary/90"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Add Note
                </Button>
              </div>
              <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
                <CardContent className="p-6">
                  {patient.clinicalNotes && patient.clinicalNotes.length > 0 ? (
                    <div className="space-y-4">
                      {patient.clinicalNotes.map((note) => (
                        <div key={note.id} className="p-4 border border-border rounded-lg">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h3 className="font-semibold">{note.title}</h3>
                              <p className="text-sm text-muted-foreground">{note.date} • {note.doctor}</p>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveNote(note.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                          <p className="text-sm text-foreground">{note.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No clinical notes yet</p>
                      <Button 
                        onClick={() => setShowNoteModal(true)}
                        variant="outline"
                        className="mt-4"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Add First Note
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Right Column - Additional Info */}
          <div className="space-y-6">
            {/* Emergency Contact */}
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-500" />
                  Emergency Contact
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="font-semibold">{patient.emergencyContact?.primaryRelationship}</p>
                  <p className="text-sm">{patient.emergencyContact?.primary}</p>
                </div>
                <div>
                  <p className="font-semibold text-sm">Backup Contact</p>
                  <p className="text-sm">{patient.emergencyContact?.backup}</p>
                </div>
              </CardContent>
            </Card>

            {/* Medical Summary */}
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Medical Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm">Patient Since</span>
                  <span className="font-semibold">{patient.medicalSummary?.patientSince}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Total Visits</span>
                  <span className="font-semibold">{patient.medicalSummary?.totalVisits}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Last Updated</span>
                  <span className="font-semibold">{patient.medicalSummary?.lastUpdated}</span>
                </div>
              </CardContent>
            </Card>

            {/* Allergies */}
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  Allergies
                </CardTitle>
              </CardHeader>
              <CardContent>
                {patient.allergies && patient.allergies.length > 0 ? (
                  <div className="space-y-2">
                    {patient.allergies.map((allergy, index) => (
                      <Badge key={index} variant="outline" className="bg-red-50 text-red-700 border-red-200 mr-2 mb-2">
                        {allergy}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No known allergies</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Modals */}
        <AddPrescriptionModal
          isOpen={showPrescriptionModal}
          onClose={() => setShowPrescriptionModal(false)}
          onAddPrescription={handleAddPrescription}
          patientName={patient.name}
        />

        <AddNoteModal
          isOpen={showNoteModal}
          onClose={() => setShowNoteModal(false)}
          onAddNote={handleAddNote}
        />

        <AddRecordModal
          isOpen={showRecordModal}
          onClose={() => setShowRecordModal(false)}
          onAddRecord={handleAddRecord}
        />
      </div>
    </div>
  );
};

export default PatientDetail;