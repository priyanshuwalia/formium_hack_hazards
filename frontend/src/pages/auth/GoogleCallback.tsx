import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { loginWithGoogle } from "../../api/auth";
import { GOOGLE_AUTH_STATE_KEY } from "../../components/GoogleAuthButton";
import { useAuth } from "../../context/AuthContext";

const GoogleCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const hasStarted = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    const completeGoogleLogin = async () => {
      const code = searchParams.get("code");
      const state = searchParams.get("state");
      const googleError = searchParams.get("error");
      const storedState = sessionStorage.getItem(GOOGLE_AUTH_STATE_KEY);
      sessionStorage.removeItem(GOOGLE_AUTH_STATE_KEY);

      if (googleError) {
        setError("Google sign-in was cancelled or denied.");
        return;
      }

      if (!code || !state || !storedState || state !== storedState) {
        setError("Google sign-in could not be verified. Please try again.");
        return;
      }

      try {
        const redirectUri = `${window.location.origin}/auth/google/callback`;
        const res = await loginWithGoogle(code, redirectUri);
        login(res.data.token, res.data.user);
        navigate("/home", { replace: true });
      } catch (err: any) {
        setError(err.response?.data?.error || "Google sign-in failed.");
      }
    };

    completeGoogleLogin();
  }, [login, navigate, searchParams]);

  return (
    <div className="flex min-h-screen w-screen items-center justify-center bg-gray-100 p-4 font-inter dark:bg-gray-900">
      <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow-2xl dark:bg-gray-800">
        <h1 className="text-2xl font-bold text-zinc-800 dark:text-white">
          Completing Google sign-in
        </h1>
        {error ? (
          <>
            <p className="mt-4 text-sm text-red-500">{error}</p>
            <Link
              to="/login"
              className="mt-6 inline-flex rounded-md bg-[#0075DE]/90 px-5 py-2 font-semibold text-white transition hover:bg-[#006ACD]"
            >
              Back to login
            </Link>
          </>
        ) : (
          <p className="mt-4 text-sm text-zinc-500 dark:text-gray-400">
            Please wait while we finish securely signing you in.
          </p>
        )}
      </div>
    </div>
  );
};

export default GoogleCallback;
