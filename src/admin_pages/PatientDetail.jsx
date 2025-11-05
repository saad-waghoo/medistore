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
  FileText,
  Pill,
  Plus,
  Upload,
  X,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { getAdminUsers, getAllMedicalRecords, getAllPrescriptions, getAllAppointments } from "@/lib/api";
import { config } from "@/config";
import { Button } from "@/admin_components/ui/button";
import { Badge } from "@/admin_components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/admin_components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/admin_components/ui/dialog";
import { Input } from "@/admin_components/ui/input";
import { Label } from "@/admin_components/ui/label";
import { Textarea } from "@/admin_components/ui/textarea";

const PatientDetail = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [recordFormData, setRecordFormData] = useState({
    title: "",
    description: "",
    date: new Date().toISOString().split('T')[0],
    notes: "",
    attachments: []
  });
  const [prescriptionFormData, setPrescriptionFormData] = useState({
    medicationName: "",
    dosage: "",
    duration: "",
    instructions: ""
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [submittingRecord, setSubmittingRecord] = useState(false);
  const [submittingPrescription, setSubmittingPrescription] = useState(false);

  useEffect(() => {
    const fetchPatientData = async () => {
      try {
        setLoading(true);
        
        const [usersRes, recordsRes, prescriptionsRes, appointmentsRes] = await Promise.all([
          getAdminUsers(),
          getAllMedicalRecords(),
          getAllPrescriptions(),
          getAllAppointments()
        ]);

        const foundPatient = usersRes.data.find(u => u._id === patientId && u.role.toLowerCase() === 'patient');
        
        if (!foundPatient) {
          setError('Patient not found');
          setLoading(false);
          return;
        }

        setPatient(foundPatient);
        setMedicalRecords(recordsRes.data.filter(r => r.patient?._id === patientId));
        setPrescriptions(prescriptionsRes.data.filter(p => p.patient?._id === patientId));
        setAppointments(appointmentsRes.data.filter(a => a.patient?._id === patientId));
        setError(null);
      } catch (err) {
        console.error('Error fetching patient data:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (patientId) {
      fetchPatientData();
    }
  }, [patientId]);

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
      const token = localStorage.getItem('token');
      const recordData = {
        patientId: patientId,
        title: recordFormData.title,
        description: recordFormData.description,
        date: recordFormData.date,
        notes: recordFormData.notes,
        attachments: recordFormData.attachments
      };
      
      const response = await fetch(`${config.API_URL}/admin/medical-records`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(recordData)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add medical record');
      }
      
      // Refresh medical records
      const recordsRes = await getAllMedicalRecords();
      setMedicalRecords(recordsRes.data.filter(r => r.patient?._id === patientId));
      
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
      alert('Failed to add medical record: ' + err.message);
    } finally {
      setSubmittingRecord(false);
    }
  };

  const handleAddPrescription = async (e) => {
    e.preventDefault();
    setSubmittingPrescription(true);
    
    try {
      const token = localStorage.getItem('token');
      const prescriptionData = {
        patientId: patientId,
        medicationName: prescriptionFormData.medicationName,
        dosage: prescriptionFormData.dosage,
        duration: prescriptionFormData.duration,
        instructions: prescriptionFormData.instructions
      };
      
      const response = await fetch(`${config.API_URL}/admin/prescriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(prescriptionData)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add prescription');
      }
      
      // Refresh prescriptions
      const prescriptionsRes = await getAllPrescriptions();
      setPrescriptions(prescriptionsRes.data.filter(p => p.patient?._id === patientId));
      
      setShowPrescriptionModal(false);
      setPrescriptionFormData({
        medicationName: "",
        dosage: "",
        duration: "",
        instructions: ""
      });
      alert('Prescription added successfully!');
    } catch (err) {
      console.error('Error adding prescription:', err);
      alert('Failed to add prescription: ' + err.message);
    } finally {
      setSubmittingPrescription(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading patient information...</p>
        </div>
      </div>
    );
  }

  if (error || !patient) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <p className="text-red-500 mb-4">Error: {error || 'Patient not found'}</p>
        <Button onClick={() => navigate('/admin/users')}>Back to Manage Users</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30 p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" onClick={() => navigate("/admin/users")} className="p-2 hover:bg-white/80 backdrop-blur-sm">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-foreground">{patient.name}</h1>
            <p className="text-muted-foreground mt-1">
              {patient.age ? `${patient.age} years old` : 'Age not provided'} - {patient.gender || 'Gender not specified'} {patient.bloodType ? `- Blood type ${patient.bloodType}` : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Contact Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-primary" />
                  <span className="text-sm">{patient.email}</span>
                </div>
                {patient.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-primary" />
                    <span className="text-sm">{patient.phone}</span>
                  </div>
                )}
                {patient.address && (
                  <div className="flex items-center gap-3">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span className="text-sm">{patient.address}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {(patient.conditions?.length > 0 || patient.allergens?.length > 0) && (
              <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-primary" />
                    Medical History
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {patient.conditions?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-2">Conditions</p>
                      <div className="flex flex-wrap gap-2">
                        {patient.conditions.map((condition, idx) => (
                          <Badge key={idx} variant="secondary">{condition}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {patient.allergens?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-2">Allergies</p>
                      <div className="flex flex-wrap gap-2">
                        {patient.allergens.map((allergy, idx) => (
                          <Badge key={idx} variant="destructive">{allergy}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Medical Records ({medicalRecords.length})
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
                {medicalRecords.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No medical records found</p>
                ) : (
                  <div className="space-y-4">
                    {medicalRecords.map((record) => (
                      <div key={record._id} className="p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold text-foreground">{record.title}</h3>
                          <span className="text-xs text-muted-foreground">
                            {new Date(record.date).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{record.description}</p>
                        {record.notes && <p className="text-xs text-muted-foreground italic">Notes: {record.notes}</p>}
                        {record.doctor && <p className="text-xs text-muted-foreground mt-2">By: Dr. {record.doctor.name}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Pill className="h-5 w-5 text-primary" />
                  Active Prescriptions ({prescriptions.length})
                </CardTitle>
                <Button 
                  onClick={() => setShowPrescriptionModal(true)}
                  className="bg-gradient-to-br from-primary to-blue-600"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Prescription
                </Button>
              </CardHeader>
              <CardContent>
                {prescriptions.length === 0 ? (
                  <p className="text-center text-muted-foreground py-6">No prescriptions found</p>
                ) : (
                  <div className="space-y-3">
                    {prescriptions.map((prescription) => (
                      <div key={prescription._id} className="p-4 border border-border rounded-lg">
                        <h3 className="font-semibold text-foreground mb-1">{prescription.medicationName}</h3>
                        <p className="text-sm text-muted-foreground mb-1">{prescription.dosage}</p>
                        {prescription.duration && <p className="text-xs text-muted-foreground">Duration: {prescription.duration}</p>}
                        {prescription.instructions && <p className="text-xs text-muted-foreground italic">Instructions: {prescription.instructions}</p>}
                        {prescription.doctor && <p className="text-xs text-muted-foreground mt-2">Prescribed by: Dr. {prescription.doctor.name}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-white/80 backdrop-blur-sm border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  Appointments ({appointments.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {appointments.length === 0 ? (
                  <p className="text-center text-muted-foreground py-6">No appointments found</p>
                ) : (
                  <div className="space-y-3">
                    {appointments.map((appointment) => (
                      <div key={appointment._id} className="p-4 border border-border rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-primary" />
                            <span className="font-semibold text-sm">{new Date(appointment.date).toLocaleDateString()}</span>
                          </div>
                          <Badge variant={appointment.status === "completed" ? "secondary" : appointment.status === "scheduled" ? "default" : "outline"}>
                            {appointment.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{appointment.time}</p>
                        {appointment.doctor && <p className="text-xs text-muted-foreground mt-2">With: Dr. {appointment.doctor.name}</p>}
                        {appointment.reason && <p className="text-xs text-muted-foreground mt-1">Reason: {appointment.reason}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Add Medical Record Modal */}
      <Dialog open={showRecordModal} onOpenChange={setShowRecordModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Medical Record</DialogTitle>
            <DialogDescription>
              Add a new medical record for {patient.name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddRecord}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={recordFormData.title}
                  onChange={(e) => setRecordFormData({...recordFormData, title: e.target.value})}
                  placeholder="e.g., Annual Checkup, Blood Test Results"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={recordFormData.description}
                  onChange={(e) => setRecordFormData({...recordFormData, description: e.target.value})}
                  placeholder="Detailed description of the medical record"
                  rows={4}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={recordFormData.date}
                  onChange={(e) => setRecordFormData({...recordFormData, date: e.target.value})}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  value={recordFormData.notes}
                  onChange={(e) => setRecordFormData({...recordFormData, notes: e.target.value})}
                  placeholder="Any additional notes or observations"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="attachments">Attachments</Label>
                <Input
                  id="attachments"
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                />
                {selectedFiles.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                        <span className="text-sm">{file.originalName}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowRecordModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingRecord}>
                {submittingRecord ? 'Adding...' : 'Add Record'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Prescription Modal */}
      <Dialog open={showPrescriptionModal} onOpenChange={setShowPrescriptionModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Prescription</DialogTitle>
            <DialogDescription>
              Add a new prescription for {patient.name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddPrescription}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="medicationName">Medication Name *</Label>
                <Input
                  id="medicationName"
                  value={prescriptionFormData.medicationName}
                  onChange={(e) => setPrescriptionFormData({...prescriptionFormData, medicationName: e.target.value})}
                  placeholder="e.g., Amoxicillin"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dosage">Dosage *</Label>
                <Input
                  id="dosage"
                  value={prescriptionFormData.dosage}
                  onChange={(e) => setPrescriptionFormData({...prescriptionFormData, dosage: e.target.value})}
                  placeholder="e.g., 500mg"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="duration">Duration *</Label>
                <Input
                  id="duration"
                  value={prescriptionFormData.duration}
                  onChange={(e) => setPrescriptionFormData({...prescriptionFormData, duration: e.target.value})}
                  placeholder="e.g., 7 days"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="instructions">Instructions</Label>
                <Textarea
                  id="instructions"
                  value={prescriptionFormData.instructions}
                  onChange={(e) => setPrescriptionFormData({...prescriptionFormData, instructions: e.target.value})}
                  placeholder="Special instructions for taking this medication"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowPrescriptionModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingPrescription}>
                {submittingPrescription ? 'Adding...' : 'Add Prescription'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PatientDetail;
