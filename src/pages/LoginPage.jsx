import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { login } from "@/lib/api";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

const handleSignIn = async (e) => {
  e.preventDefault();
  setError("");
  setSubmitting(true);
  try {
    const user = await login({ email, password });
    localStorage.setItem("medistore:user", JSON.stringify(user));
    navigate("/patient"); // 👈 go straight to Patient Dashboard
  } catch (err) {
    setError(err.message || "Sign in failed");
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

        <div className="bg-white rounded-lg shadow-sm p-8">
          <h2 className="text-xl font-semibold text-center mb-6">Welcome Back</h2>

          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Email address</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-[#e5e5e5] border-0"
                placeholder="patient@medistore.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-[#e5e5e5] border-0"
                required
              />
            </div>

            {error ? <p className="text-sm text-red-600">{error}</p> : null}

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#14b8a6] hover:bg-[#14b8a6]/90 text-white font-medium"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </Button>

            <p className="text-center text-sm">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/")} // ✅ goes to Role Selection
                className="text-[#14b8a6]"
              >
                Sign up
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
