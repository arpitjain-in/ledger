import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/core/supabaseClient";
import { useAuth } from "../hooks/useAuth";
import "./EmailOtpLogin.css";

const EmailOtpLogin: React.FC = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState<string>("");
  const [otp, setOtp] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [messageType, setMessageType] = useState<"success" | "error">();
  const [showOtpInput, setShowOtpInput] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (user && !loading) {
      navigate("/dashboard");
    }
  }, [user, loading, navigate]);

  const sendOtp = async () => {
    setIsLoading(true);
    const { error } = await supabase.auth.signInWithOtp({ email });
    setIsLoading(false);
    if (error) {
      setMessage(error.message);
      setMessageType("error");
    } else {
      setMessage("OTP sent to your email");
      setMessageType("success");
      setShowOtpInput(true);
    }
  };

  const verifyOtp = async () => {
    setIsLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: "email",
    });
    setIsLoading(false);
    if (error) {
      setMessage(error.message);
      setMessageType("error");
    } else {
      setMessage("Logged in successfully!");
      setMessageType("success");
      // Navigate to dashboard after successful login
      setTimeout(() => {
        navigate("/dashboard");
      }, 1000); // Small delay to show success message
    }
  };

  return (
    <div className="login-page">
      <div className="login-container fade-in">
        <h2 className="login-title">Login with Email OTP</h2>
        <div className="form-group">
          <input
            type="email"
            placeholder="Your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            disabled={showOtpInput || isLoading}
          />
        </div>
        {!showOtpInput && (
          <button
            onClick={sendOtp}
            className={`button button-primary`}
            disabled={isLoading}
          >
            {isLoading ? "Sending..." : "Send OTP"}
          </button>
        )}
        {showOtpInput && (
          <div className="otp-container fade-in">
            <div className="form-group">
              <input
                type="text"
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="input-field"
                disabled={isLoading}
              />
            </div>
            <button
              onClick={verifyOtp}
              className={`button button-success`}
              disabled={isLoading}
            >
              {isLoading ? "Verifying..." : "Verify OTP"}
            </button>
          </div>
        )}
        {message && (
          <div
            className={`message ${
              messageType === "success" ? "message-success" : "message-error"
            } fade-in`}
          >
            {message}
          </div>
        )}
      </div>
    </div>
  );
};

export default EmailOtpLogin;
