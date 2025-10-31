import React from "react";

const Index = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold text-foreground">
          Welcome to the Doctor Dashboard
        </h1>
        <p className="text-xl text-muted-foreground">
          Start managing your patients, appointments, and prescriptions here.
        </p>
      </div>
    </div>
  );
};

export default Index;
