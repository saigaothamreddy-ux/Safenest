import React from "react";
import { Navigate } from "react-router-dom";
import { type UserRole, useAuth } from "../context/AuthContext";

export const ProtectedRoute: React.FC<{
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}> = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-[#786355]">
        Loading your secure session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  if (allowedRoles && !user.roles.some((r) => allowedRoles.includes(r))) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="rounded-2xl bg-white border border-[#E5DACB] p-8">
          <h2 className="text-xl font-bold text-[#3E2D23]">Access Restricted</h2>
          <p className="text-sm text-[#544135] mt-2">
            Your account role ({user.roles.join(", ")}) does not have permission to view this dashboard.
          </p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
};
