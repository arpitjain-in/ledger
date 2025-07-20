import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/core/supabaseClient";

const InactivityHandler: React.FC = () => {
  const navigate = useNavigate();
  const inActivityTimer = 60 * 1000 * 60 * 6;
  useEffect(() => {
    let timer: NodeJS.Timeout;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        await supabase.auth.signOut();
        navigate("/login");
      }, inActivityTimer);
    };
    const events = ["mousemove", "keydown", "mousedown", "touchstart"];
    events.forEach((event) => window.addEventListener(event, resetTimer));
    resetTimer();
    return () => {
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
    };
  }, [navigate]);
  return null;
};

export default InactivityHandler;
