import { Badge } from "@/components/Badge";
import { Phone, Mail, MapPin } from "lucide-react";

export default function PatientDashboard() {
  const patient = {
    name: "Ruhan Naik",
    age: 20,
    gender: "Male",
    bloodType: "B+",
    phone: "+91 7738284087",
    email: "ruhannaik@gmail.com",
    address: "B1302 Runwal Elegante, Lokhandwala",
    lastVisit: "March 14th, 2025",
    conditions: ["Hypothyroid", "Type 2 diabetes"],
    allergens: ["Penicillin", "Cashews"],
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#e0f2ed] rounded-lg p-8">
        <h1 className="text-4xl font-bold text-foreground mb-2">{patient.name}</h1>
        <p className="text-muted-foreground">
          {patient.age} years old . {patient.gender} . Blood type {patient.bloodType}
        </p>

        <div className="flex flex-wrap gap-8 mt-8">
          <div className="flex items-center gap-2 text-foreground">
            <Phone className="w-5 h-5" />
            <span>{patient.phone}</span>
          </div>
          <div className="flex items-center gap-2 text-foreground">
            <Mail className="w-5 h-5" />
            <span>{patient.email}</span>
          </div>
          <div className="flex items-center gap-2 text-foreground">
            <MapPin className="w-5 h-5" />
            <span>{patient.address}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="font-semibold text-foreground mb-4">Last Visit</h3>
          <p className="text-2xl font-medium text-foreground">{patient.lastVisit}</p>
        </div>

        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="font-semibold text-foreground mb-4">Active Conditions</h3>
          <div className="flex flex-wrap gap-2">
            {patient.conditions.map((condition) => (
              <Badge key={condition} variant="condition">
                {condition}
              </Badge>
            ))}
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="font-semibold text-foreground mb-4">Known Allergens</h3>
          <div className="flex flex-wrap gap-2">
            {patient.allergens.map((allergen) => (
              <Badge key={allergen} variant="allergen">
                {allergen}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
