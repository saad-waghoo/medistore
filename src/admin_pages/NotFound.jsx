import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/admin_components/ui/button";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <div
      className={`flex min-h-screen items-center justify-center ${
        isAdminRoute ? "bg-background" : "bg-gray-100"
      }`}
    >
      <div className="text-center p-6">
        <h1 className="mb-4 text-5xl font-bold text-primary">404</h1>
        <p className="mb-4 text-lg text-muted-foreground">
          Oops! The page you’re looking for doesn’t exist.
        </p>
        <Button
          onClick={() => navigate(isAdminRoute ? "/admin" : "/")}
          className="bg-primary hover:bg-primary/90"
        >
          Return to {isAdminRoute ? "Dashboard" : "Home"}
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
