import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useIsAdmin() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const query = useQuery({
    queryKey: ["is-admin", user?.id ?? null],
    enabled: isAuthenticated && Boolean(user?.id),
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async () => {
      if (!user?.id) return false;
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (error) return false;
      return data?.role === "admin";
    },
  });

  return {
    isAdmin: query.data === true,
    isLoading: authLoading || (isAuthenticated && query.isLoading),
  };
}