import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { linkVisitorToUser, trackVisit } from "@/lib/salesTracking";

const TRACKED_PATHS = new Set(["/", "/vsl", "/planos", "/login", "/onboarding"]);

export function useSalesTracking() {
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    if (TRACKED_PATHS.has(location.pathname)) {
      trackVisit(location.pathname, location.search);
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (user?.id) {
      linkVisitorToUser(user.id);
    }
  }, [user?.id]);
}