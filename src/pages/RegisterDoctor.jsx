import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { register } from "@/lib/api";

export default function RegisterDoctor() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    registrationNumber: "",
    specialization: "",
    experience: "",
    hospitalName: "",
    contact: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        role: "doctor",
        name: form.fullName,
        email: form.email,
        password: form.password,
        meta: {
          registrationNumber: form.registrationNumber,
          specialization: form.specialization,
          experience: form.experience,
          hospitalName: form.hospitalName,
          contact: form.contact,
        },
      };
      const user = await register(payload);
      localStorage.setItem("medistore:user", JSON.stringify(user));
      navigate("/doctor"); // go to doctor dashboard (you can change later)
    } catch (err) {
      setError(err.message || "Sign up failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">
            <span className="text-foreground">Medi</span>
            <span className="text-[#14b8a6]">Store</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            your secure digital health record buddy
          </p>
        </div>

        <form onSubmit={onSubmit} className="bg-white rounded-lg shadow-sm p-8 space-y-4">
          <h2 className="text-xl font-semibold text-center mb-2">Doctor Registration</h2>

          <div>
            <label className="block text-sm font-medium mb-2">Full Name</label>
            <Input name="fullName" value={form.fullName} onChange={onChange} className="bg-[#e5e5e5] border-0" required />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Email address</label>
            <Input type="email" name="email" value={form.email} onChange={onChange} className="bg-[#e5e5e5] border-0" required />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Password</label>
            <Input type="password" name="password" value={form.password} onChange={onChange} className="bg-[#e5e5e5] border-0" required />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Confirm Password</label>
            <Input type="password" name="confirmPassword" value={form.confirmPassword} onChange={onChange} className="bg-[#e5e5e5] border-0" required />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Medical Registration Number</label>
            <Input name="registrationNumber" value={form.registrationNumber} onChange={onChange} className="bg-[#e5e5e5] border-0" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Specialization</label>
            <select
              name="specialization"
              value={form.specialization}
              onChange={onChange}
              className="w-full bg-[#e5e5e5] border-0 rounded-md px-3 py-2"
            >
              <option value="">Select specialization</option>
              <option>General Physician</option>
              <option>Cardiology</option>
              <option>Pediatrics</option>
              <option>Dermatology</option>
              <option>Orthopedics</option>
              <option>Neurology</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Years of Experience</label>
            <Input type="number" min="0" name="experience" value={form.experience} onChange={onChange} className="bg-[#e5e5e5] border-0" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Clinic/Hospital Name</label>
            <Input name="hospitalName" value={form.hospitalName} onChange={onChange} className="bg-[#e5e5e5] border-0" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Contact Number</label>
            <Input name="contact" value={form.contact} onChange={onChange} placeholder="+91 9876543210" className="bg-[#e5e5e5] border-0" />
          </div>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <Button type="submit" disabled={submitting} className="w-full bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium">
            {submitting ? "Creating..." : "Register as Doctor"}
          </Button>

          <p className="text-center text-sm">
            Already have an account?{" "}
            <button type="button" onClick={() => navigate("/login")} className="text-[#14b8a6]">
              Sign in
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
