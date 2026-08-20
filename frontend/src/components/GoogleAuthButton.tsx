import googleIcon from "../assets/google-color-icon.svg";

const GOOGLE_AUTH_STATE_KEY = "formbuddy:google-auth-state";

type GoogleAuthButtonProps = {
  onError: (message: string) => void;
};

const createState = () => {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
};

const GoogleAuthButton = ({ onError }: GoogleAuthButtonProps) => {
  const handleGoogleAuth = () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      onError("Google sign-in is not configured.");
      return;
    }

    const state = createState();
    const redirectUri = `${window.location.origin}/auth/google/callback`;

    sessionStorage.setItem(GOOGLE_AUTH_STATE_KEY, state);

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
    });

    window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  };

  return (
    <button
      type="button"
      onClick={handleGoogleAuth}
      className="flex w-full items-center justify-center rounded-md border border-gray-300 dark:border-gray-600 py-2.5 font-semibold text-gray-700 dark:text-gray-300 transition hover:bg-gray-100 dark:hover:bg-gray-700"
    >
      <img src={googleIcon} alt="Google" className="mr-2 h-5 w-5" />
      Continue with Google
    </button>
  );
};

export { GOOGLE_AUTH_STATE_KEY };
export default GoogleAuthButton;
