import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getProfile } from "../services/profileService";
import { canSeePote } from "../config/features";
import RouteFallback from "./RouteFallback/RouteFallback";

export default function AdminRoute({
  children,
  poteOnly = false,
}: {
  children: React.ReactNode;
  /** Além de admin, exige o e-mail liberado para o Pote (config/features). */
  poteOnly?: boolean;
}) {
  const [status, setStatus] = useState<"loading" | "allowed" | "denied">(
    "loading",
  );

  useEffect(() => {
    let active = true;

    getProfile()
      .then((profile) => {
        if (active)
          setStatus(
            profile?.isAdmin && (!poteOnly || canSeePote(profile.email))
              ? "allowed"
              : "denied",
          );
      })
      .catch(() => {
        if (active) setStatus("denied");
      });

    return () => {
      active = false;
    };
  }, [poteOnly]);

  if (status === "loading") {
    return <RouteFallback />;
  }

  if (status === "denied") {
    return <Navigate to="/oratio/home" replace />;
  }

  return children;
}
