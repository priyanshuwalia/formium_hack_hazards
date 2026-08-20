import prisma from "../../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";

const JWT_SECRET = process.env.JWT_SECRET!;

type GoogleTokenInfo = {
    email?: string;
    email_verified?: boolean | string;
    aud?: string;
    name?: string;
    picture?: string;
};

type GoogleTokenResponse = {
    access_token?: string;
    id_token?: string;
    error?: string;
    error_description?: string;
};

const signToken = (userId: string) => jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: "3h" });

const toAuthResponse = (user: {
    id: string;
    email: string;
    name?: string | null;
    bio?: string | null;
    profilePicture?: string | null;
}) => ({
    token: signToken(user.id),
    user: {
        id: user.id,
        email: user.email,
        name: user.name ?? undefined,
        bio: user.bio ?? undefined,
        profilePicture: user.profilePicture ?? undefined,
    },
});

export const registerUser = async (email: string, password: string) => {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) throw new Error("Email already Registered");

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { email, password: hashedPassword } })
    return toAuthResponse(user);

};

export const loginUser = async (email: string, password: string) => {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new Error("Invalid Credentials");

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new Error("Invalid credentials");

    return toAuthResponse(user);
}

const isAllowedGoogleRedirectUri = (redirectUri: string) => {
    try {
        const { origin, pathname } = new URL(redirectUri);
        const allowedOrigins = [
            "https://form-buddy-v68o.vercel.app",
            "http://localhost:5173",
        ];

        return allowedOrigins.includes(origin) && pathname === "/auth/google/callback";
    } catch {
        return false;
    }
};

export const googleLogin = async (code: string, redirectUri: string) => {
    if (!code) throw new Error("Google authorization code is required");
    if (!redirectUri || !isAllowedGoogleRedirectUri(redirectUri)) {
        throw new Error("Invalid Google redirect URI");
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) throw new Error("Google sign-in is not configured");

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: "authorization_code",
        }),
    });

    const tokenBody = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenRes.ok || !tokenBody.id_token) {
        throw new Error(tokenBody.error_description || tokenBody.error || "Invalid Google authorization code");
    }

    const tokenInfoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokenBody.id_token)}`);
    if (!tokenInfoRes.ok) throw new Error("Invalid Google ID token");

    const tokenInfo = (await tokenInfoRes.json()) as GoogleTokenInfo;
    if (tokenInfo.aud !== clientId) throw new Error("Invalid Google token audience");

    const emailVerified = tokenInfo.email_verified === true || tokenInfo.email_verified === "true";
    if (!tokenInfo.email || !emailVerified) throw new Error("Google email is not verified");

    const existingUser = await prisma.user.findUnique({ where: { email: tokenInfo.email } });
    if (existingUser) return toAuthResponse(existingUser);

    const password = await bcrypt.hash(`google:${randomUUID()}:${randomUUID()}`, 10);
    const user = await prisma.user.create({
        data: {
            email: tokenInfo.email,
            password,
            name: tokenInfo.name,
            profilePicture: tokenInfo.picture,
        },
    });

    return toAuthResponse(user);
};
